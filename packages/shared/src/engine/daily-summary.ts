import type { MealType } from "../domain/enums.js";
import type { MacroTotals } from "../schemas/nutrition.js";
import type { DailySummaryMetrics } from "../schemas/summary.js";
import { DEFAULT_SLEEP_TARGET_HOURS, DEFAULT_STEPS_TARGET } from "../constants.js";
import { calculateAdherenceScore } from "./adherence.js";
import { sumMacroTotals } from "./macros.js";
import { roundKcal, roundMacro, roundPct } from "./rounding.js";

export interface DailySummaryInput {
  /** Günün geçerli hedefleri (aktif plandaki `dailyTargets` veya danışan hedefleri). */
  targets: {
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
    waterMl: number;
    /** Günlük adım hedefi; verilmezse `DEFAULT_STEPS_TARGET`. */
    steps?: number;
    /** Günlük uyku hedefi (saat); verilmezse `DEFAULT_SLEEP_TARGET_HOURS`. */
    sleepHours?: number;
  };
  /** Aktif plandaki öğün sayısı. */
  plannedMealsCount: number;
  /** O gün girilmiş öğün logları. */
  meals: readonly { mealType: MealType; totals: MacroTotals }[];
  /** O günün su loglarının toplamı (ml). */
  waterConsumedMl: number;
  /** Kalite girilmeden (yalnızca süre) kaydedilmiş uyku da olabilir. */
  sleep?: { durationHours: number; quality?: number | null } | null;
  /** Günün toplam adım sayısı (kayıt yoksa 0). */
  steps?: number | null;
  supplementsTakenCount: number;
  supplementsPlannedCount: number;
}

/**
 * Tamamlanma yüzdesi: `round(tüketilen / hedef * 100)`. Hedef aşımını göstermek için
 * 100 ile sınırlanmaz; hedef 0 ise `null`.
 */
export function calculateCompletionPct(consumed: number, target: number): number | null {
  if (!Number.isFinite(target) || target <= 0) return null;
  return roundPct((Math.max(0, consumed) / target) * 100);
}

/**
 * Günün `SUMMARY` metriklerini saf olarak hesaplar. Öğün/su/uyku/takviye işlemlerinden sonra
 * API bu fonksiyonun çıktısını TransactWriteItems ile detay kaydıyla birlikte yazar.
 *
 * `loggedMealsCount`, girilen **farklı öğün tipi** sayısıdır: aynı öğüne iki kayıt
 * girmek öğün tamamlama oranını şişirmez.
 */
export function calculateDailySummary(input: DailySummaryInput): DailySummaryMetrics {
  const consumed = sumMacroTotals(input.meals.map((m) => m.totals));
  const targets = {
    kcal: roundKcal(Math.max(0, input.targets.kcal)),
    protein: roundMacro(Math.max(0, input.targets.protein)),
    carbs: roundMacro(Math.max(0, input.targets.carbs)),
    fat: roundMacro(Math.max(0, input.targets.fat)),
  };
  const loggedMealsCount = new Set(input.meals.map((m) => m.mealType)).size;
  const plannedMealsCount = Math.max(0, Math.trunc(input.plannedMealsCount));

  const adherence = calculateAdherenceScore({ loggedMealsCount, plannedMealsCount, consumed, targets });

  const waterConsumedMl = Math.max(0, Math.round(input.waterConsumedMl));
  const waterTargetMl = Math.max(0, Math.round(input.targets.waterMl));
  const steps = Math.max(0, Math.round(input.steps ?? 0));
  const targetSteps = Math.max(0, Math.round(input.targets.steps ?? DEFAULT_STEPS_TARGET));
  const sleepDurationHours = input.sleep ? roundMacro(Math.max(0, input.sleep.durationHours)) : null;
  const targetSleepHours = roundMacro(Math.max(0, input.targets.sleepHours ?? DEFAULT_SLEEP_TARGET_HOURS));
  const supplementsPlannedCount = Math.max(0, Math.trunc(input.supplementsPlannedCount));
  const supplementsTakenCount = Math.min(
    Math.max(0, Math.trunc(input.supplementsTakenCount)),
    supplementsPlannedCount,
  );

  return {
    consumedKcal: consumed.kcal,
    targetKcal: targets.kcal,
    kcalCompletionPct: calculateCompletionPct(consumed.kcal, targets.kcal),
    consumedProtein: consumed.protein,
    targetProtein: targets.protein,
    proteinCompletionPct: calculateCompletionPct(consumed.protein, targets.protein),
    consumedCarbs: consumed.carbs,
    targetCarbs: targets.carbs,
    carbsCompletionPct: calculateCompletionPct(consumed.carbs, targets.carbs),
    consumedFat: consumed.fat,
    targetFat: targets.fat,
    fatCompletionPct: calculateCompletionPct(consumed.fat, targets.fat),
    loggedMealsCount,
    plannedMealsCount,
    mealCompletionPct: adherence.mealCompletionPct,
    macroProximityPct: adherence.macroProximityPct,
    adherencePct: adherence.adherencePct,
    waterConsumedMl,
    waterTargetMl,
    waterCompletionPct: calculateCompletionPct(waterConsumedMl, waterTargetMl),
    sleepDurationHours,
    sleepQuality: input.sleep?.quality ?? null,
    targetSleepHours,
    sleepCompletionPct: calculateCompletionPct(sleepDurationHours ?? 0, targetSleepHours),
    steps,
    targetSteps,
    stepsCompletionPct: calculateCompletionPct(steps, targetSteps),
    supplementsTakenCount,
    supplementsPlannedCount,
    supplementsCompletionPct: calculateCompletionPct(supplementsTakenCount, supplementsPlannedCount),
  };
}

/**
 * Dönem içi ortalama günlük adım: yalnızca adım girilen (> 0) günlerin ortalaması, tam sayıya
 * yuvarlanır. Hiç kayıt yoksa `null` (kayıtsız günler ortalamayı sıfıra çekmez).
 */
export function averageLoggedSteps(values: readonly (number | null | undefined)[]): number | null {
  const logged = values.filter((v): v is number => typeof v === "number" && v > 0);
  if (logged.length === 0) return null;
  return Math.round(logged.reduce((s, v) => s + v, 0) / logged.length);
}
