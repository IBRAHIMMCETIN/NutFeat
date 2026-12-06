import { z } from "zod";
import { IdSchema, IsoDateSchema, IsoDateTimeSchema } from "./common.js";

const pct = z.number().int().nonnegative().nullable();

/** `SUMMARY` kaydının hesaplanan metrik alanları (bkz. `calculateDailySummary`). */
export const DailySummaryMetricsSchema = z.object({
  consumedKcal: z.number().int().nonnegative(),
  targetKcal: z.number().int().nonnegative(),
  kcalCompletionPct: pct,
  consumedProtein: z.number().nonnegative(),
  targetProtein: z.number().nonnegative(),
  proteinCompletionPct: pct,
  consumedCarbs: z.number().nonnegative(),
  targetCarbs: z.number().nonnegative(),
  carbsCompletionPct: pct,
  consumedFat: z.number().nonnegative(),
  targetFat: z.number().nonnegative(),
  fatCompletionPct: pct,
  loggedMealsCount: z.number().int().nonnegative(),
  plannedMealsCount: z.number().int().nonnegative(),
  mealCompletionPct: pct,
  macroProximityPct: pct,
  /** 0–100; hesaplanamıyorsa (plan ve hedef yoksa) `null`. */
  adherencePct: z.number().int().min(0).max(100).nullable(),
  waterConsumedMl: z.number().int().nonnegative(),
  waterTargetMl: z.number().int().nonnegative(),
  waterCompletionPct: pct,
  sleepDurationHours: z.number().nonnegative().nullable(),
  sleepQuality: z.number().int().min(1).max(5).nullable(),
  // Uyku hedefi sonradan eklendi: eski SUMMARY kayıtları varsayılanla okunur (API güncel hedefle tamamlar).
  targetSleepHours: z.number().nonnegative().default(7.5),
  sleepCompletionPct: pct.default(null),
  // Adım alanları sonradan eklendi: eski SUMMARY kayıtları varsayılanlarla okunur.
  steps: z.number().int().nonnegative().default(0),
  targetSteps: z.number().int().nonnegative().default(0),
  stepsCompletionPct: pct.default(null),
  supplementsTakenCount: z.number().int().nonnegative(),
  supplementsPlannedCount: z.number().int().nonnegative(),
  supplementsCompletionPct: pct,
});
export type DailySummaryMetrics = z.infer<typeof DailySummaryMetricsSchema>;

export const DailySummarySchema = DailySummaryMetricsSchema.extend({
  clientId: IdSchema,
  tenantId: IdSchema,
  date: IsoDateSchema,
  updatedAt: IsoDateTimeSchema,
});
export type DailySummary = z.infer<typeof DailySummarySchema>;
