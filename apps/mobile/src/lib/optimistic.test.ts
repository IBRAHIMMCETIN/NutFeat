import { describe, expect, it } from "vitest";
import type { DayView } from "@nutfeat/shared/client";
import {
  withOptimisticMeal,
  withOptimisticSleep,
  withOptimisticSteps,
  withOptimisticWater,
} from "./optimistic";

const day = {
  date: "2026-12-05",
  meals: [],
  water: [],
  sleep: null,
  steps: null,
  summary: {
    consumedKcal: 0,
    targetKcal: 2000,
    kcalCompletionPct: 0,
    consumedProtein: 0,
    targetProtein: 100,
    proteinCompletionPct: 0,
    consumedCarbs: 0,
    targetCarbs: 200,
    carbsCompletionPct: 0,
    consumedFat: 0,
    targetFat: 60,
    fatCompletionPct: 0,
    loggedMealsCount: 0,
    plannedMealsCount: 4,
    mealCompletionPct: 0,
    macroProximityPct: 0,
    adherencePct: 0,
    waterConsumedMl: 1000,
    waterTargetMl: 2500,
    waterCompletionPct: 40,
    sleepDurationHours: null,
    sleepQuality: null,
    targetSleepHours: 7.5,
    sleepCompletionPct: 0,
    steps: 0,
    targetSteps: 8000,
    stepsCompletionPct: 0,
    supplementsTakenCount: 0,
    supplementsPlannedCount: 0,
    supplementsCompletionPct: null,
  },
} satisfies DayView;

describe("optimistic gün güncellemeleri", () => {
  it("uyku süresini elle girilmiş olarak yazar ve hedef yüzdesini günceller", () => {
    const next = withOptimisticSleep(day, 7.54);
    expect(next.sleep).toMatchObject({ durationHours: 7.5, source: "MANUAL", quality: null });
    expect(next.summary).toMatchObject({ sleepDurationHours: 7.5, sleepCompletionPct: 100 });
    expect(withOptimisticSleep(day, -1).summary.sleepDurationHours).toBe(0);
  });

  it("öğünü ekler ve tüketilen kalori/makroyu anında artırır", () => {
    const next = withOptimisticMeal(day, {
      mealId: "tmp",
      mealType: "BREAKFAST",
      items: [],
      totals: { kcal: 500, protein: 30, carbs: 50, fat: 15, fiber: 3 },
    });
    expect(next.summary).toMatchObject({
      consumedKcal: 500,
      consumedProtein: 30,
      kcalCompletionPct: 25,
      loggedMealsCount: 1,
    });
    expect(day.meals).toHaveLength(0);
  });

  it("su ekler ve yüzdeyi günceller", () => {
    expect(withOptimisticWater(day, 250).summary).toMatchObject({
      waterConsumedMl: 1250,
      waterCompletionPct: 50,
    });
  });

  it("adımı yazar ve hedef yüzdesini günceller", () => {
    const next = withOptimisticSteps(day, 6000);
    expect(next.steps).toBe(6000);
    expect(next.summary).toMatchObject({ steps: 6000, stepsCompletionPct: 75 });
  });
});
