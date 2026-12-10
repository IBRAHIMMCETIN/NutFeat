import {
  ClientProfileSchema,
  DEFAULT_NOTIFICATION_PREFS,
  DIETARY_PROFILE_FIELDS,
  DailySummaryMetricsSchema,
  SK_PREFIX,
  keys,
  type ClientProfile,
  type CreateClientInput,
  type DailySummaryMetrics,
  type DailyTargets,
  type UpdateClientProfileInput,
  type UpdateClientTargetsInput,
} from "@nutfeat/shared";
import type { Db, Item, Page } from "../../shared/db/dynamo.js";

export function toClientItem(profile: ClientProfile, cognitoSub: string): Item {
  return {
    ...keys.clientProfile(profile.tenantId, profile.clientId),
    ...keys.clientProfileByCognitoSub(cognitoSub),
    entity: "CLIENT",
    cognitoSub,
    ...profile,
  };
}

/**
 * `SET <map>.<alan> = …, updatedAt = :now` ifadesi: yalnızca tanımlı hedef alanlarını yazar.
 * Danışan profili (`targets`) ve aktif diyet planı (`dailyTargets`) için ortak kullanılır.
 */
export function targetsUpdate(
  mapAttr: string,
  targets: Record<string, unknown>,
  now: string,
): {
  UpdateExpression: string;
  ExpressionAttributeNames: Record<string, string>;
  ExpressionAttributeValues: Record<string, unknown>;
} {
  const names: Record<string, string> = { "#targetsMap": mapAttr, "#updatedAt": "updatedAt" };
  const values: Record<string, unknown> = { ":now": now };
  const sets = ["#updatedAt = :now"];
  Object.entries(targets).forEach(([key, value], i) => {
    if (value === undefined) return;
    names[`#t${i}`] = key;
    values[`:t${i}`] = value;
    sets.push(`#targetsMap.#t${i} = :t${i}`);
  });
  return {
    UpdateExpression: `SET ${sets.join(", ")}`,
    ExpressionAttributeNames: names,
    ExpressionAttributeValues: values,
  };
}

export function fromClientItem(item: Item): ClientProfile {
  return ClientProfileSchema.parse(item);
}

export function newClientProfile(
  input: CreateClientInput,
  ids: { tenantId: string; clientId: string },
  now: string,
): ClientProfile {
  return {
    clientId: ids.clientId,
    tenantId: ids.tenantId,
    fullName: input.fullName,
    email: input.email.toLowerCase(),
    ...(input.phone !== undefined ? { phone: input.phone } : {}),
    ...(input.birthDate !== undefined ? { birthDate: input.birthDate } : {}),
    ...(input.gender !== undefined ? { gender: input.gender } : {}),
    ...(input.heightCm !== undefined ? { heightCm: input.heightCm } : {}),
    targets: input.targets,
    ...dietaryFieldsOf(input),
    notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
    status: "INVITED",
    createdAt: now,
    updatedAt: now,
  };
}

/** Kayıt sırasında girilen beslenme bilgileri: yalnızca dolu alanlar yazılır. */
function dietaryFieldsOf(input: CreateClientInput): Partial<ClientProfile> {
  const out: Partial<ClientProfile> = {};
  if (input.dietaryPreferences?.length) out.dietaryPreferences = input.dietaryPreferences;
  if (input.allergens?.length) out.allergens = input.allergens;
  if (input.dislikedFoods?.length) out.dislikedFoods = input.dislikedFoods;
  if (input.dietaryNotes) out.dietaryNotes = input.dietaryNotes;
  return out;
}

/** Profil güncellemesindeki `dailyWaterMl`/`dailySteps` → `{ waterMl, steps }` (yalnızca gönderilenler). */
export function profileTargetPatch(
  input: Pick<UpdateClientProfileInput, "dailyWaterMl" | "dailySteps">,
): Partial<Pick<DailyTargets, "waterMl" | "steps">> {
  const out: Partial<Pick<DailyTargets, "waterMl" | "steps">> = {};
  if (input.dailyWaterMl !== undefined) out.waterMl = input.dailyWaterMl;
  if (input.dailySteps !== undefined) out.steps = input.dailySteps;
  return out;
}

/** Güncellemede beslenme bilgisi alanlarından biri var mı? */
export function touchesDietary(input: UpdateClientProfileInput): boolean {
  return DIETARY_PROFILE_FIELDS.some((f) => input[f] !== undefined);
}

export type DaySummarySnapshot = Pick<
  DailySummaryMetrics,
  | "adherencePct"
  | "consumedKcal"
  | "targetKcal"
  | "loggedMealsCount"
  | "plannedMealsCount"
  | "waterConsumedMl"
  | "waterTargetMl"
  | "waterCompletionPct"
  | "sleepDurationHours"
  | "sleepQuality"
  | "steps"
  | "targetSteps"
  | "supplementsTakenCount"
  | "supplementsPlannedCount"
>;

const SNAPSHOT_FIELDS = [
  "adherencePct",
  "consumedKcal",
  "targetKcal",
  "loggedMealsCount",
  "plannedMealsCount",
  "waterConsumedMl",
  "waterTargetMl",
  "waterCompletionPct",
  "sleepDurationHours",
  "sleepQuality",
  "steps",
  "targetSteps",
  "supplementsTakenCount",
  "supplementsPlannedCount",
] as const;

function toSnapshot(item: Item): DaySummarySnapshot | null {
  const parsed = DailySummaryMetricsSchema.pick(
    Object.fromEntries(SNAPSHOT_FIELDS.map((f) => [f, true])) as Record<
      (typeof SNAPSHOT_FIELDS)[number],
      true
    >,
  ).safeParse(item);
  return parsed.success ? parsed.data : null;
}

/** Bir günlük özet listesini çekerken taranacak azami sayfa sayısı (danışan sayısıyla sınırlıdır). */
const MAX_SUMMARY_PAGES = 10;

export class ClientsRepository {
  constructor(private readonly db: Db) {}

  async create(profile: ClientProfile, cognitoSub: string): Promise<void> {
    await this.db.put(toClientItem(profile, cognitoSub), { ConditionExpression: "attribute_not_exists(PK)" });
  }

  /** Erişim deseni 1: `PK = TENANT#<tId>`, `SK begins_with CLIENT#` (sayfalı). */
  async listByTenant(tenantId: string, limit: number, cursor?: string): Promise<Page<ClientProfile>> {
    const page = await this.db.query({
      partition: keys.tenantProfile(tenantId).PK,
      sortKey: { beginsWith: SK_PREFIX.client },
      limit,
      cursor: cursor ?? null,
    });
    return { items: page.items.map(fromClientItem), nextCursor: page.nextCursor };
  }

  async get(tenantId: string, clientId: string): Promise<ClientProfile | null> {
    const item = await this.db.get(keys.clientProfile(tenantId, clientId));
    return item ? fromClientItem(item) : null;
  }

  /** Yalnızca gönderilen hedef alanlarını günceller (kayıt yoksa ConditionalCheckFailed → 409). */
  async updateTargets(
    tenantId: string,
    clientId: string,
    targets: UpdateClientTargetsInput,
    now: string,
  ): Promise<ClientProfile> {
    const attrs = await this.db.update({
      Key: keys.clientProfile(tenantId, clientId),
      ...targetsUpdate("targets", targets, now),
      ConditionExpression: "attribute_exists(PK)",
      ReturnValues: "ALL_NEW",
    });
    return fromClientItem(attrs ?? {});
  }

  /**
   * Demografik & hedef alanlarını günceller; `null` gelen alan kayıttan kaldırılır
   * (kayıt yoksa ConditionalCheckFailed → 409).
   */
  async updateProfile(
    tenantId: string,
    clientId: string,
    input: UpdateClientProfileInput,
    now: string,
    options: { markDietaryCompleted?: boolean } = {},
  ): Promise<ClientProfile> {
    const { dailyWaterMl, dailySteps, ...rest } = input;
    const fields: Record<string, unknown> = { ...rest };
    // Boş not, notu kaldırmak demektir.
    if (fields.dietaryNotes === "") fields.dietaryNotes = null;
    if (fields.medicalNotes === "") fields.medicalNotes = null;
    if (options.markDietaryCompleted) fields.dietaryCompletedAt = now;
    const names: Record<string, string> = { "#updatedAt": "updatedAt" };
    const values: Record<string, unknown> = { ":now": now };
    const sets = ["#updatedAt = :now"];
    const removes: string[] = [];
    Object.entries(fields).forEach(([key, value], i) => {
      if (value === undefined) return;
      names[`#f${i}`] = key;
      if (value === null) {
        removes.push(`#f${i}`);
      } else {
        values[`:f${i}`] = value;
        sets.push(`#f${i} = :f${i}`);
      }
    });
    // Günlük su/adım hedefleri profilin `targets` haritasına yazılır (diğer hedefler korunur).
    const targetPatch = profileTargetPatch({ dailyWaterMl, dailySteps });
    if (Object.keys(targetPatch).length) {
      names["#targets"] = "targets";
      Object.entries(targetPatch).forEach(([key, value], i) => {
        names[`#tg${i}`] = key;
        values[`:tg${i}`] = value;
        sets.push(`#targets.#tg${i} = :tg${i}`);
      });
    }
    const attrs = await this.db.update({
      Key: keys.clientProfile(tenantId, clientId),
      UpdateExpression: `SET ${sets.join(", ")}${removes.length ? ` REMOVE ${removes.join(", ")}` : ""}`,
      ConditionExpression: "attribute_exists(PK)",
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ReturnValues: "ALL_NEW",
    });
    return fromClientItem(attrs ?? {});
  }

  /**
   * Mobil klinik modu kart özeti: danışan başına son ölçüm (PK sorgusu, Limit 1, ters sıra) ve
   * son 7 günün SUMMARY kayıtlarından (BatchGet) en yeni `updatedAt`. Scan kullanılmaz.
   */
  async insights(
    clientIds: readonly string[],
    dates: readonly string[],
  ): Promise<Map<string, { latestWeightKg: number | null; lastActivityAt: string | null }>> {
    const out = new Map<string, { latestWeightKg: number | null; lastActivityAt: string | null }>();
    const summaryKeys = clientIds.flatMap((clientId) =>
      dates.map((date) => ({ PK: keys.clientDay(clientId, date), SK: keys.summarySk() })),
    );
    const [weights, summaries] = await Promise.all([
      Promise.all(
        clientIds.map(async (clientId) => {
          const page = await this.db.query({
            partition: keys.clientRoot(clientId),
            sortKey: { beginsWith: SK_PREFIX.tanita },
            limit: 1,
            scanForward: false,
          });
          const w = page.items[0]?.weightKg;
          return [clientId, typeof w === "number" ? w : null] as const;
        }),
      ),
      summaryKeys.length ? this.db.batchGet(summaryKeys) : Promise.resolve([]),
    ]);
    for (const [clientId, latestWeightKg] of weights)
      out.set(clientId, { latestWeightKg, lastActivityAt: null });
    for (const s of summaries) {
      const clientId = typeof s.clientId === "string" ? s.clientId : undefined;
      const at = typeof s.updatedAt === "string" ? s.updatedAt : undefined;
      const entry = clientId ? out.get(clientId) : undefined;
      if (entry && at && (!entry.lastActivityAt || at > entry.lastActivityAt)) entry.lastActivityAt = at;
    }
    return out;
  }

  /** Erişim deseni 3: `GSI1PK = TENANT#<tId>#DATE#<date>` → danışan bazlı günlük özetler. */
  async daySummaries(tenantId: string, date: string): Promise<Map<string, DaySummarySnapshot>> {
    const result = new Map<string, DaySummarySnapshot>();
    let cursor: string | null = null;
    for (let i = 0; i < MAX_SUMMARY_PAGES; i++) {
      const page: Page = await this.db.query({
        index: "GSI1",
        partition: keys.gsi1.tenantDate(tenantId, date),
        limit: 100,
        cursor,
      });
      for (const item of page.items) {
        const clientId = typeof item.clientId === "string" ? item.clientId : undefined;
        const snapshot = toSnapshot(item);
        if (clientId && snapshot) result.set(clientId, snapshot);
      }
      cursor = page.nextCursor;
      if (!cursor) break;
    }
    return result;
  }
}
