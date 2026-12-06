import {
  DEFAULT_SLEEP_TARGET_HOURS,
  DEFAULT_STEPS_TARGET,
  DailySummaryMetricsSchema,
  MealLogSchema,
  calculateDailySummary,
  keys,
  type DailySummaryMetrics,
  type MealLog,
} from "@nutfeat/shared";
import type { Db, Item, TransactItemInput } from "../../shared/db/dynamo.js";
import { AppError, toAppError } from "../../shared/errors.js";
import { ClientsRepository } from "../clients/clients.repository.js";
import { DietPlansRepository } from "../diet-plans/diet-plans.repository.js";

/** Bir günün tüm kayıtları (erişim deseni 4: `PK = CLIENT#<cId>#<tarih>` — tek sorgu). */
export interface DayRecords {
  meals: MealLog[];
  waterLogs: { sk: string; amountMl: number; loggedAt: string }[];
  sleep: {
    durationHours: number;
    quality: number | null;
    bedTime?: string;
    wakeTime?: string;
    source?: "MANUAL" | "HEALTH_SYNC";
  } | null;
  supplementsTaken: number;
  /** Günün toplam adım sayısı (`STEPS` kaydı); kayıt yoksa `null`. */
  steps: number | null;
  summary: (DailySummaryMetrics & { version: number }) | null;
}

export interface DayTargets {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  waterMl: number;
  steps: number;
  /** Günlük uyku hedefi (saat). */
  sleepHours: number;
  plannedMealsCount: number;
}

const MAX_DAY_PAGES = 5;

type TargetSource = Partial<Record<Exclude<keyof DayTargets, "plannedMealsCount">, number>>;

/**
 * Günün hedefleri (saf): diyetisyenin danışan profilindeki "Günlük Hedefler" her zaman önceliklidir;
 * profilde olmayan alan aktif diyet planından, o da yoksa varsayılandan tamamlanır.
 */
export function resolveDayTargets(
  profile: TargetSource | undefined,
  plan: TargetSource | undefined,
  plannedMealsCount: number,
): DayTargets {
  const pick = (k: keyof TargetSource, fallback: number) => profile?.[k] ?? plan?.[k] ?? fallback;
  return {
    kcal: pick("kcal", 0),
    protein: pick("protein", 0),
    carbs: pick("carbs", 0),
    fat: pick("fat", 0),
    waterMl: pick("waterMl", 0),
    steps: pick("steps", DEFAULT_STEPS_TARGET),
    sleepHours: pick("sleepHours", DEFAULT_SLEEP_TARGET_HOURS),
    plannedMealsCount,
  };
}

function parseSummary(item: Item): (DailySummaryMetrics & { version: number }) | null {
  const parsed = DailySummaryMetricsSchema.safeParse(item);
  if (!parsed.success) return null;
  return { ...parsed.data, version: typeof item.version === "number" ? item.version : 0 };
}

export class DayRepository {
  constructor(private readonly db: Db) {}

  async load(clientId: string, date: string): Promise<DayRecords> {
    const records: DayRecords = {
      meals: [],
      waterLogs: [],
      sleep: null,
      supplementsTaken: 0,
      steps: null,
      summary: null,
    };
    let cursor: string | null = null;
    for (let page = 0; page < MAX_DAY_PAGES; page++) {
      const res: { items: Item[]; nextCursor: string | null } = await this.db.query({
        partition: keys.clientDay(clientId, date),
        limit: 100,
        cursor,
        consistentRead: true,
      });
      for (const item of res.items) {
        const sk = String(item.SK);
        if (sk.startsWith("MEAL#")) {
          const meal = MealLogSchema.safeParse(item);
          if (meal.success) records.meals.push(meal.data);
        } else if (sk === "SUMMARY") {
          records.summary = parseSummary(item);
        } else if (sk.startsWith("WATER#")) {
          records.waterLogs.push({
            sk,
            amountMl: Number(item.amountMl ?? 0),
            loggedAt: String(item.loggedAt ?? ""),
          });
        } else if (sk === "SLEEP") {
          records.sleep = {
            durationHours: Number(item.durationHours ?? 0),
            quality: typeof item.quality === "number" ? item.quality : null,
            ...(item.source === "HEALTH_SYNC" || item.source === "MANUAL" ? { source: item.source } : {}),
            ...(typeof item.bedTime === "string" ? { bedTime: item.bedTime } : {}),
            ...(typeof item.wakeTime === "string" ? { wakeTime: item.wakeTime } : {}),
          };
        } else if (sk === "STEPS") {
          records.steps = Number(item.steps ?? 0);
        } else if (sk.startsWith("SUPP_LOG#") && item.taken === true) {
          records.supplementsTaken++;
        }
      }
      cursor = res.nextCursor;
      if (!cursor) break;
    }
    records.meals.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return records;
  }

  /** Günün hedefleri: aktif diyet planı (öğün sayısıyla) yoksa danışan profilindeki hedefler. */
  async targets(tenantId: string, clientId: string): Promise<DayTargets> {
    // Adım hedefi diyetisyenin danışan profilindeki "Günlük Hedefler"den gelir (plan olsa da).
    const [plan, profile] = await Promise.all([
      new DietPlansRepository(this.db).getActive(clientId),
      new ClientsRepository(this.db).get(tenantId, clientId),
    ]);
    const active = plan && plan.tenantId === tenantId ? plan : null;
    return resolveDayTargets(profile?.targets, active?.dailyTargets, active?.meals.length ?? 0);
  }

  /**
   * Hedefler değiştiğinde günün mevcut `SUMMARY` kaydını güncel hedeflerle yeniden yazar
   * (diyetisyen paneli GSI1 üzerinden bu kaydı okur). Kayıt yoksa ya da eşzamanlı yazım
   * olduysa dokunmaz; bir sonraki öğün/su/uyku kaydı özeti zaten güncel hedefle hesaplar.
   */
  async refreshSummaryTargets(
    tenantId: string,
    clientId: string,
    date: string,
    now: string,
  ): Promise<boolean> {
    const [day, targets] = await Promise.all([this.load(clientId, date), this.targets(tenantId, clientId)]);
    if (!day.summary) return false;
    try {
      await this.writeWithSummary({
        tenantId,
        clientId,
        date,
        detailOps: [],
        previous: day.summary,
        metrics: DayRepository.compute(day, targets),
        now,
      });
      return true;
    } catch (err) {
      if (toAppError(err).status === 409) return false;
      throw err;
    }
  }

  static compute(day: Omit<DayRecords, "summary">, targets: DayTargets): DailySummaryMetrics {
    return calculateDailySummary({
      targets,
      plannedMealsCount: targets.plannedMealsCount,
      meals: day.meals,
      waterConsumedMl: day.waterLogs.reduce((s, w) => s + w.amountMl, 0),
      sleep: day.sleep,
      steps: day.steps,
      // Takviye planları Faz 3'te (T3.5) bağlanacak; o zamana kadar takviye uyumu hesaplanmaz.
      supplementsTakenCount: 0,
      supplementsPlannedCount: 0,
    });
  }

  /**
   * Detay kaydı(ları) ile `SUMMARY` kaydını tek TransactWriteItems içinde yazar (kural 3: atomik günlük özet).
   * Özet sürümü (version) iyimser kilit olarak kullanılır; eşzamanlı yazımda 409 döner, yarım durum oluşmaz.
   */
  async writeWithSummary(params: {
    tenantId: string;
    clientId: string;
    date: string;
    detailOps: TransactItemInput[];
    previous: DayRecords["summary"];
    metrics: DailySummaryMetrics;
    now: string;
  }): Promise<void> {
    const { tenantId, clientId, date, previous, metrics, now } = params;
    const version = (previous?.version ?? 0) + 1;
    const summaryItem: Item = {
      PK: keys.clientDay(clientId, date),
      SK: keys.summarySk(),
      GSI1PK: keys.gsi1.tenantDate(tenantId, date),
      GSI1SK: `CLIENT#${clientId}`,
      entity: "DAILY_SUMMARY",
      tenantId,
      clientId,
      date,
      ...metrics,
      version,
      updatedAt: now,
    };
    const summaryOp: TransactItemInput = previous
      ? {
          Put: {
            Item: summaryItem,
            ConditionExpression: "#version = :expected",
            ExpressionAttributeNames: { "#version": "version" },
            ExpressionAttributeValues: { ":expected": previous.version },
          },
        }
      : { Put: { Item: summaryItem, ConditionExpression: "attribute_not_exists(PK)" } };

    try {
      await this.db.transactWrite([...params.detailOps, summaryOp]);
    } catch (err) {
      const appErr = toAppError(err);
      if (appErr.status === 409) {
        throw new AppError(409, "DAY_CONFLICT", "Günlük kayıt eşzamanlı güncellendi, lütfen tekrar deneyin", {
          cause: err,
        });
      }
      throw err;
    }
  }
}
