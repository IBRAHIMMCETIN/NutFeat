import { calculateCompletionPct, sumMacroTotals, type MacroTotals, type MealType } from "@nutfeat/shared";
import type { DayView, MealLogView } from "@nutfeat/shared/client";

/**
 * API cevabı beklenmeden gün görünümüne geçici öğün ekler (optimistic UI). Sunucu cevabı gelince
 * sorgu yenilenir; hata olursa çağıran taraf önceki görünüme geri döner.
 */
export function withOptimisticMeal(
  day: DayView,
  meal: {
    mealId: string;
    mealType: MealType;
    totals: MacroTotals;
    items: MealLogView["items"];
    photoUrl?: string | null;
  },
): DayView {
  const now = new Date().toISOString();
  const optimistic: MealLogView = {
    mealId: meal.mealId,
    clientId: "",
    tenantId: "",
    date: day.date,
    mealType: meal.mealType,
    items: meal.items,
    totals: meal.totals,
    reviewStatus: "PENDING_REVIEW",
    dietitianComment: null,
    reviewedAt: null,
    createdAt: now,
    updatedAt: now,
    photoUrl: meal.photoUrl ?? null,
  };
  const meals = [...day.meals, optimistic];
  const consumed = sumMacroTotals(meals.map((m) => m.totals));
  const s = day.summary;
  return {
    ...day,
    meals,
    summary: {
      ...s,
      consumedKcal: consumed.kcal,
      consumedProtein: consumed.protein,
      consumedCarbs: consumed.carbs,
      consumedFat: consumed.fat,
      kcalCompletionPct: calculateCompletionPct(consumed.kcal, s.targetKcal),
      loggedMealsCount: new Set(meals.map((m) => m.mealType)).size,
    },
  };
}

export function withOptimisticWater(day: DayView, amountMl: number): DayView {
  const waterConsumedMl = day.summary.waterConsumedMl + amountMl;
  return {
    ...day,
    water: [...day.water, { amountMl, loggedAt: new Date().toISOString() }],
    summary: {
      ...day.summary,
      waterConsumedMl,
      waterCompletionPct: calculateCompletionPct(waterConsumedMl, day.summary.waterTargetMl),
    },
  };
}

/** Uyku süresini anında yazar (±0,5 sa veya manuel giriş); elle girilen değer `MANUAL` olur. */
export function withOptimisticSleep(day: DayView, durationHours: number): DayView {
  const value = Math.min(24, Math.max(0, Math.round(durationHours * 10) / 10));
  return {
    ...day,
    sleep: { ...(day.sleep ?? { quality: null }), durationHours: value, source: "MANUAL" },
    summary: {
      ...day.summary,
      sleepDurationHours: value,
      sleepCompletionPct: calculateCompletionPct(value, day.summary.targetSleepHours),
    },
  };
}

/** Günün toplam adımını anında yazar (hızlı artış veya manuel giriş). */
export function withOptimisticSteps(day: DayView, steps: number): DayView {
  const value = Math.max(0, Math.round(steps));
  return {
    ...day,
    steps: value,
    summary: {
      ...day.summary,
      steps: value,
      stepsCompletionPct: calculateCompletionPct(value, day.summary.targetSteps),
    },
  };
}
