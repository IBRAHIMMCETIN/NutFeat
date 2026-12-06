import { describe, expect, it } from "vitest";
import {
  DailySummaryMetricsSchema,
  averageLoggedSteps,
  calculateCompletionPct,
  calculateDailySummary,
} from "../src/index.js";

const targets = { kcal: 2000, protein: 100, carbs: 200, fat: 60, waterMl: 2500 };

describe("calculateDailySummary", () => {
  const summary = calculateDailySummary({
    targets,
    plannedMealsCount: 5,
    meals: [
      { mealType: "BREAKFAST", totals: { kcal: 400, protein: 30, carbs: 40, fat: 15, fiber: 5 } },
      { mealType: "BREAKFAST", totals: { kcal: 100, protein: 5, carbs: 10, fat: 3, fiber: 1 } },
      { mealType: "LUNCH", totals: { kcal: 700, protein: 45.5, carbs: 70.2, fat: 25.1, fiber: 8 } },
    ],
    waterConsumedMl: 1700,
    sleep: { durationHours: 7.5, quality: 4 },
    supplementsTakenCount: 2,
    supplementsPlannedCount: 3,
  });

  it("tüketilen toplamları ve hedefleri yazar", () => {
    expect(summary).toMatchObject({
      consumedKcal: 1200,
      targetKcal: 2000,
      consumedProtein: 80.5,
      consumedCarbs: 120.2,
      consumedFat: 43.1,
    });
  });

  it("öğün sayısı farklı öğün tipine göre sayılır", () => {
    expect(summary.loggedMealsCount).toBe(2);
    expect(summary.plannedMealsCount).toBe(5);
    expect(summary.mealCompletionPct).toBe(40);
  });

  it("uyum skorunu hesaplar: 0.4*40 + 0.6*68.11 = 57", () => {
    expect(summary.macroProximityPct).toBe(68);
    expect(summary.adherencePct).toBe(57);
  });

  it("tamamlanma yüzdelerini hesaplar", () => {
    expect(summary.kcalCompletionPct).toBe(60);
    expect(summary.carbsCompletionPct).toBe(60);
    expect(summary.fatCompletionPct).toBe(72);
    expect(summary.waterCompletionPct).toBe(68);
    expect(summary.supplementsCompletionPct).toBe(67);
  });

  it("uyku ve su alanlarını yazar", () => {
    expect(summary).toMatchObject({
      waterConsumedMl: 1700,
      waterTargetMl: 2500,
      sleepDurationHours: 7.5,
      sleepQuality: 4,
    });
  });

  it("uyku hedefi varsayılan 7,5 sa; özel hedef ve kalitesiz uyku desteklenir", () => {
    expect(summary).toMatchObject({ targetSleepHours: 7.5, sleepCompletionPct: 100 });
    const custom = calculateDailySummary({
      targets: { ...targets, sleepHours: 8 },
      plannedMealsCount: 0,
      meals: [],
      waterConsumedMl: 0,
      sleep: { durationHours: 6 },
      supplementsTakenCount: 0,
      supplementsPlannedCount: 0,
    });
    expect(custom).toMatchObject({
      sleepDurationHours: 6,
      sleepQuality: null,
      targetSleepHours: 8,
      sleepCompletionPct: 75,
    });
    expect(DailySummaryMetricsSchema.safeParse(custom).success).toBe(true);
  });

  it("çıktı DailySummaryMetrics şemasına uyar", () => {
    expect(DailySummaryMetricsSchema.safeParse(summary).success).toBe(true);
  });

  it("boş gün: uyku yoksa null, takviye planı yoksa null yüzde", () => {
    const empty = calculateDailySummary({
      targets,
      plannedMealsCount: 5,
      meals: [],
      waterConsumedMl: 0,
      supplementsTakenCount: 0,
      supplementsPlannedCount: 0,
    });
    expect(empty).toMatchObject({
      consumedKcal: 0,
      loggedMealsCount: 0,
      adherencePct: 0,
      sleepDurationHours: null,
      sleepQuality: null,
      supplementsCompletionPct: null,
    });
    expect(DailySummaryMetricsSchema.safeParse(empty).success).toBe(true);
  });

  it("alınan takviye planlanandan fazla olamaz", () => {
    const s = calculateDailySummary({
      targets,
      plannedMealsCount: 5,
      meals: [],
      waterConsumedMl: 0,
      supplementsTakenCount: 5,
      supplementsPlannedCount: 3,
    });
    expect(s.supplementsTakenCount).toBe(3);
    expect(s.supplementsCompletionPct).toBe(100);
  });
});

describe("calculateCompletionPct", () => {
  it("hedef aşımı 100 ile sınırlanmaz", () => {
    expect(calculateCompletionPct(3000, 2500)).toBe(120);
  });
  it("hedef 0 ise null", () => {
    expect(calculateCompletionPct(500, 0)).toBeNull();
  });
});

describe("adım takibi", () => {
  const base = {
    targets,
    plannedMealsCount: 0,
    meals: [],
    waterConsumedMl: 0,
    supplementsTakenCount: 0,
    supplementsPlannedCount: 0,
  };

  it("hedef verilmezse 8.000 adım varsayılır ve tamamlanma yüzdesi hesaplanır", () => {
    const s = calculateDailySummary({ ...base, steps: 7450 });
    expect(s).toMatchObject({ steps: 7450, targetSteps: 8000, stepsCompletionPct: 93 });
  });

  it("diyetisyenin hedefini kullanır; kayıt yoksa 0 adım", () => {
    const s = calculateDailySummary({ ...base, targets: { ...targets, steps: 10000 } });
    expect(s).toMatchObject({ steps: 0, targetSteps: 10000, stepsCompletionPct: 0 });
  });

  it("eski SUMMARY kayıtları adım alanları olmadan da okunur", () => {
    const s = calculateDailySummary({ ...base, steps: 5000 });
    const { steps: _s, targetSteps: _t, stepsCompletionPct: _p, ...legacy } = s;
    const parsed = DailySummaryMetricsSchema.parse(legacy);
    expect(parsed).toMatchObject({ steps: 0, targetSteps: 0, stepsCompletionPct: null });
  });

  it("ortalama adım yalnızca kayıtlı günlerden hesaplanır", () => {
    expect(averageLoggedSteps([7000, 0, null, 8001, undefined])).toBe(7501);
    expect(averageLoggedSteps([0, null])).toBeNull();
  });
});
