import {
  DietPlanSchema,
  MEAL_TYPES,
  keys,
  type CreateDietPlanInput,
  type DailyTargets,
  type DietPlan,
  type PlannedMeal,
} from "@nutfeat/shared";
import type { Db, Item, TransactItemInput } from "../../shared/db/dynamo.js";
import { toAppError } from "../../shared/errors.js";
import { targetsUpdate } from "../clients/clients.repository.js";

/** Aktif plan işaretçisi: `PK = CLIENT#<cId>`, `SK = ACTIVE_PLAN`. Her yayında `version` artar. */
interface ActivePlanPointer {
  planSk: string;
  planId: string;
  version: number;
}

const mealOrder = (m: PlannedMeal) => MEAL_TYPES.indexOf(m.type);

/** Öğünleri saat sırasına (eşitse öğün tipi sırasına) dizer. */
export function sortMeals(meals: readonly PlannedMeal[]): PlannedMeal[] {
  return [...meals].sort(
    (a, b) => a.scheduledTime.localeCompare(b.scheduledTime) || mealOrder(a) - mealOrder(b),
  );
}

export function newDietPlan(
  input: CreateDietPlanInput,
  ids: { tenantId: string; clientId: string; planId: string },
  now: string,
): DietPlan {
  return {
    planId: ids.planId,
    clientId: ids.clientId,
    tenantId: ids.tenantId,
    title: input.title,
    startDate: input.startDate,
    ...(input.endDate !== undefined ? { endDate: input.endDate } : {}),
    status: "ACTIVE",
    dailyTargets: input.dailyTargets,
    meals: sortMeals(input.meals),
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    createdAt: now,
    updatedAt: now,
  };
}

export function toPlanItem(plan: DietPlan, createdBy: string): Item {
  return {
    PK: keys.clientRoot(plan.clientId),
    SK: keys.dietPlanSk(plan.startDate, plan.planId),
    GSI1PK: keys.gsi1.tenantPlans(plan.tenantId),
    GSI1SK: keys.gsi1.planStatusSk(plan.clientId, plan.status),
    entity: "DIET_PLAN",
    createdBy,
    ...plan,
  };
}

export function fromPlanItem(item: Item): DietPlan {
  return DietPlanSchema.parse(item);
}

function parsePointer(item: Item | null): ActivePlanPointer | null {
  if (!item) return null;
  const { planSk, planId, version } = item;
  if (typeof planSk !== "string" || typeof planId !== "string" || typeof version !== "number") return null;
  return { planSk, planId, version };
}

export class DietPlansRepository {
  constructor(private readonly db: Db) {}

  private pointerKey(clientId: string) {
    return { PK: keys.clientRoot(clientId), SK: keys.activePlanPointerSk() };
  }

  /**
   * Yeni planı atomik olarak yayınlar (TransactWriteItems):
   * 1. Yeni plan kaydı (ACTIVE) — `attribute_not_exists(PK)`
   * 2. Varsa önceki ACTIVE plan → ARCHIVED — `#status = ACTIVE` koşuluyla
   * 3. Aktif plan işaretçisi — sürüm (version) koşuluyla iyimser kilit
   * Eşzamanlı iki yayın olursa biri koşul hatasıyla düşer (409) ve hiçbir yarım durum oluşmaz.
   */
  async publish(
    plan: DietPlan,
    createdBy: string,
    now: string,
    extraOps: readonly TransactItemInput[] = [],
  ): Promise<{ archivedPlanId: string | null }> {
    const pointerKey = this.pointerKey(plan.clientId);
    const pointer = parsePointer(await this.db.get(pointerKey, { consistentRead: true }));
    const newPlanSk = keys.dietPlanSk(plan.startDate, plan.planId);

    const items: TransactItemInput[] = [
      { Put: { Item: toPlanItem(plan, createdBy), ConditionExpression: "attribute_not_exists(PK)" } },
    ];

    if (pointer) {
      items.push({
        Update: {
          Key: { PK: keys.clientRoot(plan.clientId), SK: pointer.planSk },
          UpdateExpression: "SET #status = :archived, GSI1SK = :gsi1sk, updatedAt = :now, archivedAt = :now",
          ConditionExpression: "#status = :active",
          ExpressionAttributeNames: { "#status": "status" },
          ExpressionAttributeValues: {
            ":archived": "ARCHIVED",
            ":active": "ACTIVE",
            ":gsi1sk": keys.gsi1.planStatusSk(plan.clientId, "ARCHIVED"),
            ":now": now,
          },
        },
      });
      items.push({
        Update: {
          Key: pointerKey,
          UpdateExpression: "SET planSk = :planSk, planId = :planId, #version = :next, updatedAt = :now",
          ConditionExpression: "#version = :expected",
          ExpressionAttributeNames: { "#version": "version" },
          ExpressionAttributeValues: {
            ":planSk": newPlanSk,
            ":planId": plan.planId,
            ":next": pointer.version + 1,
            ":expected": pointer.version,
            ":now": now,
          },
        },
      });
    } else {
      items.push({
        Put: {
          Item: {
            ...pointerKey,
            entity: "ACTIVE_PLAN_POINTER",
            tenantId: plan.tenantId,
            clientId: plan.clientId,
            planSk: newPlanSk,
            planId: plan.planId,
            version: 1,
            updatedAt: now,
          },
          ConditionExpression: "attribute_not_exists(PK)",
        },
      });
    }

    await this.db.transactWrite([...items, ...extraOps]);
    return { archivedPlanId: pointer?.planId ?? null };
  }

  /** Aktif plan: işaretçi (tutarlı okuma) → plan kaydı. */
  async getActive(clientId: string): Promise<DietPlan | null> {
    const pointer = parsePointer(await this.db.get(this.pointerKey(clientId), { consistentRead: true }));
    if (!pointer) return null;
    const item = await this.db.get({ PK: keys.clientRoot(clientId), SK: pointer.planSk });
    return item ? fromPlanItem(item) : null;
  }

  /**
   * Diyetisyenin "Günlük Hedefler" değişikliğini aktif plandaki `dailyTargets` alanlarına yansıtır.
   * Aktif plan yoksa (veya başka kiracıya aitse) hiçbir şey yapmaz; plan arada arşivlendiyse
   * koşul hatası yutulur. Güncellenen planın id'sini döner.
   */
  async syncDailyTargets(
    tenantId: string,
    clientId: string,
    targets: Partial<DailyTargets>,
    now: string,
  ): Promise<string | null> {
    const pointer = parsePointer(await this.db.get(this.pointerKey(clientId), { consistentRead: true }));
    if (!pointer) return null;
    const update = targetsUpdate("dailyTargets", targets, now);
    try {
      await this.db.update({
        Key: { PK: keys.clientRoot(clientId), SK: pointer.planSk },
        UpdateExpression: update.UpdateExpression,
        ConditionExpression: "#status = :active AND #tenantId = :tenantId",
        ExpressionAttributeNames: {
          ...update.ExpressionAttributeNames,
          "#status": "status",
          "#tenantId": "tenantId",
        },
        ExpressionAttributeValues: {
          ...update.ExpressionAttributeValues,
          ":active": "ACTIVE",
          ":tenantId": tenantId,
        },
      });
      return pointer.planId;
    } catch (err) {
      if (toAppError(err).status === 409) return null;
      throw err;
    }
  }
}
