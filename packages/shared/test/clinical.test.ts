import { describe, expect, it } from "vitest";
import {
  ACTIVITY_FACTORS,
  ACTIVITY_LEVELS,
  NUTRITION_GOALS,
  UpdateClientProfileInputSchema,
  ageFromBirthDate,
  calculateClinicalNutritionTargets,
  katchMcArdleBmr,
  leanBodyMassOf,
  mifflinStJeorBmr,
  selectClinicalMeasurement,
  type ClinicalNutritionTargets,
} from "../src/index.js";

const REF = "2026-12-06";

function ok(result: ReturnType<typeof calculateClinicalNutritionTargets>): ClinicalNutritionTargets {
  if (!result.ok) throw new Error(`Eksik alanlar: ${result.missing.join(", ")}`);
  return result.targets;
}

const macroKcal = (t: ClinicalNutritionTargets) => t.proteinG * 4 + t.carbsG * 4 + t.fatG * 9;

describe("ageFromBirthDate", () => {
  it("doğum günü geçmişse tam yaşı verir", () => {
    expect(ageFromBirthDate("1990-06-15", REF)).toBe(36);
  });
  it("doğum günü henüz gelmediyse bir eksik yaş verir", () => {
    expect(ageFromBirthDate("1990-12-07", REF)).toBe(35);
    expect(ageFromBirthDate("1990-12-06", REF)).toBe(36);
  });
});

describe("BMR formülleri", () => {
  it("Mifflin-St Jeor: erkek +5, kadın −161", () => {
    expect(mifflinStJeorBmr(80, 180, 30, "MALE")).toBe(800 + 1125 - 150 + 5);
    expect(mifflinStJeorBmr(80, 180, 30, "FEMALE")).toBe(800 + 1125 - 150 - 161);
  });
  it("Katch-McArdle: 370 + 21.6 × LBM", () => {
    expect(katchMcArdleBmr(60)).toBeCloseTo(1666, 6);
  });
  it("yağsız kütle: doğrudan LBM > yağ kütlesi > yağ oranı; geçersiz değer null", () => {
    expect(leanBodyMassOf({ weightKg: 80, leanBodyMassKg: 62, bodyFatPct: 10 })).toBe(62);
    expect(leanBodyMassOf({ weightKg: 80, bodyFatKg: 20, bodyFatPct: 10 })).toBe(60);
    expect(leanBodyMassOf({ weightKg: 80, bodyFatPct: 25 })).toBe(60);
    expect(leanBodyMassOf({ weightKg: 80 })).toBeNull();
    expect(leanBodyMassOf({ weightKg: 80, bodyFatPct: 0 })).toBeNull();
    expect(leanBodyMassOf({ weightKg: 80, bodyFatKg: 90 })).toBeNull();
  });
});

describe("calculateClinicalNutritionTargets", () => {
  it("vücut yağı yoksa Mifflin-St Jeor ile koruma hedefi ve makroları hesaplar", () => {
    const t = ok(
      calculateClinicalNutritionTargets(
        { gender: "FEMALE", birthDate: "1990-06-15", heightCm: 165, activityLevel: "MODERATE", goal: "MAINTENANCE" },
        { weightKg: 70 },
        REF,
      ),
    );
    // BMR = 700 + 1031.25 − 180 − 161 = 1390.25
    expect(t).toMatchObject({
      formula: "MIFFLIN_ST_JEOR",
      ageYears: 36,
      leanBodyMassKg: null,
      bmrKcal: 1390,
      tdeeKcal: 2155, // 1390.25 × 1.55
      targetKcal: 2155,
      kcalAdjustment: 0,
      bmrFloorApplied: false,
      proteinG: 112, // 1.6 g/kg × 70
      fatG: 72, // %30 → 71.8
      carbsG: 265, // (2155 − 448 − 648) / 4
    });
  });

  it("Tanita yağ oranı varsa Katch-McArdle ile yağ kaybı hedefi (en fazla 500 kcal açık)", () => {
    const t = ok(
      calculateClinicalNutritionTargets(
        { gender: "MALE", activityLevel: "ACTIVE", goal: "FAT_LOSS" },
        { weightKg: 90, bodyFatPct: 25 },
        REF,
      ),
    );
    // LBM = 67.5 → BMR = 370 + 1458 = 1828; TDEE = 3153.3; açık min(%20 = 630.6, 500) = 500
    expect(t).toMatchObject({
      formula: "KATCH_MCARDLE",
      leanBodyMassKg: 67.5,
      bmrKcal: 1828,
      tdeeKcal: 3153,
      targetKcal: 2653,
      kcalAdjustment: -500,
      proteinG: 149, // 2.2 g/kg LBM × 67.5 = 148.5
      fatG: 74, // %25 → 73.7
      carbsG: 348,
    });
  });

  it("Katch-McArdle için boy/yaş/cinsiyet gerekmez", () => {
    const r = calculateClinicalNutritionTargets(
      { activityLevel: "LIGHT", goal: "MAINTENANCE" },
      { weightKg: 70, bodyFatKg: 14 },
      REF,
    );
    expect(r.ok).toBe(true);
  });

  it("yağ kaybında hedef kalori BMR altına inmez", () => {
    const t = ok(
      calculateClinicalNutritionTargets(
        { gender: "FEMALE", birthDate: "1966-01-01", heightCm: 155, activityLevel: "SEDENTARY", goal: "FAT_LOSS" },
        { weightKg: 50 },
        REF,
      ),
    );
    // BMR = 500 + 968.75 − 300 − 161 = 1007.75; TDEE = 1209; %20 açık → 967 < BMR
    expect(t.bmrKcal).toBe(1008);
    expect(t.tdeeKcal).toBe(1209);
    expect(t.targetKcal).toBe(1008);
    expect(t.bmrFloorApplied).toBe(true);
  });

  it("yağ kaybında açık TDEE'nin %20'si (500 kcal'den azsa)", () => {
    const t = ok(
      calculateClinicalNutritionTargets(
        { gender: "FEMALE", birthDate: "1995-01-01", heightCm: 160, activityLevel: "LIGHT", goal: "FAT_LOSS" },
        { weightKg: 65 },
        REF,
      ),
    );
    expect(t.kcalAdjustment).toBe(t.targetKcal - t.tdeeKcal);
    expect(t.targetKcal).toBe(Math.round(t.tdeeKcal * 0.8));
    expect(t.bmrFloorApplied).toBe(false);
  });

  it.each([
    ["MAINTENANCE", 0],
    ["MUSCLE_GAIN", 300],
    ["WEIGHT_GAIN", 450],
  ] as const)("%s hedefinde TDEE + %i kcal", (goal, surplus) => {
    const t = ok(
      calculateClinicalNutritionTargets(
        { gender: "MALE", birthDate: "2000-03-10", heightCm: 178, activityLevel: "MODERATE", goal },
        { weightKg: 72 },
        REF,
      ),
    );
    expect(t.targetKcal - t.tdeeKcal).toBe(surplus);
  });

  it("aktivite katsayılarını uygular", () => {
    expect(ACTIVITY_FACTORS).toEqual({
      SEDENTARY: 1.2,
      LIGHT: 1.375,
      MODERATE: 1.55,
      ACTIVE: 1.725,
      VERY_ACTIVE: 1.9,
    });
    for (const level of ACTIVITY_LEVELS) {
      const t = ok(
        calculateClinicalNutritionTargets(
          { activityLevel: level, goal: "MAINTENANCE" },
          { weightKg: 80, leanBodyMassKg: 60 },
          REF,
        ),
      );
      expect(t.tdeeKcal).toBe(Math.round(1666 * ACTIVITY_FACTORS[level]));
    }
  });

  it("tüm hedef/aktivite kombinasyonlarında makro kalorisi hedef kaloriye ±6 kcal içinde eşittir", () => {
    for (const goal of NUTRITION_GOALS) {
      for (const activityLevel of ACTIVITY_LEVELS) {
        for (const m of [{ weightKg: 58, bodyFatPct: 30 }, { weightKg: 112 }, { weightKg: 75, bodyFatPct: 12 }]) {
          const t = ok(
            calculateClinicalNutritionTargets(
              { gender: "FEMALE", birthDate: "1985-05-05", heightCm: 168, activityLevel, goal },
              m,
              REF,
            ),
          );
          expect(Math.abs(macroKcal(t) - t.targetKcal)).toBeLessThanOrEqual(6);
          expect(t.proteinG).toBeGreaterThan(0);
          expect(t.carbsG).toBeGreaterThanOrEqual(0);
          expect(t.fatG).toBeGreaterThanOrEqual(Math.floor(m.weightKg * 0.6) - 1);
          expect(t.proteinG * 4).toBeLessThanOrEqual(t.targetKcal * 0.35 + 2);
        }
      }
    }
  });

  it("yağ en az 0,6 g/kg korunur", () => {
    const t = ok(
      calculateClinicalNutritionTargets(
        { gender: "MALE", birthDate: "1980-01-01", heightCm: 175, activityLevel: "SEDENTARY", goal: "FAT_LOSS" },
        { weightKg: 130 },
        REF,
      ),
    );
    expect(t.fatG).toBeGreaterThanOrEqual(78);
  });

  it("LBM'si bilinmeyen çok kilolu danışanda protein kalorinin %35'ini aşmaz", () => {
    const t = ok(
      calculateClinicalNutritionTargets(
        { gender: "FEMALE", birthDate: "1970-01-01", heightCm: 150, activityLevel: "SEDENTARY", goal: "MUSCLE_GAIN" },
        { weightKg: 140 },
        REF,
      ),
    );
    expect(t.proteinG).toBeLessThan(140 * 2);
    expect(t.proteinG * 4).toBeLessThanOrEqual(t.targetKcal * 0.35 + 2);
  });

  it("eksik alanları listeler ve hesap yapmaz", () => {
    expect(calculateClinicalNutritionTargets({}, null, REF)).toEqual({
      ok: false,
      missing: ["weightKg", "activityLevel", "goal", "gender", "birthDate", "heightCm"],
    });
    expect(
      calculateClinicalNutritionTargets(
        { gender: "MALE", birthDate: "1990-01-01", activityLevel: "LIGHT", goal: "FAT_LOSS" },
        { weightKg: 80 },
        REF,
      ),
    ).toEqual({ ok: false, missing: ["heightCm"] });
  });
});

describe("selectClinicalMeasurement", () => {
  it("ölçüm yoksa null", () => {
    expect(selectClinicalMeasurement([])).toBeNull();
  });

  it("kiloyu en son ölçümden, yağ oranını yağ içeren en son ölçümden alır", () => {
    const m = selectClinicalMeasurement([
      { measuredAt: "2026-11-01", weightKg: 82, bodyFatPct: 28 },
      { measuredAt: "2026-11-20", weightKg: 80, bodyFatPct: 27, bodyFatKg: 21.6 },
      { measuredAt: "2026-12-01", weightKg: 79 },
    ]);
    expect(m).toEqual({
      measuredAt: "2026-12-01",
      weightKg: 79,
      bodyFatPct: 27,
      bodyFatKg: null,
      bodyFatMeasuredAt: "2026-11-20",
    });
  });

  it("45 günden eski yağ ölçümünü kullanmaz (Mifflin'e düşer)", () => {
    const m = selectClinicalMeasurement([
      { measuredAt: "2026-09-01", weightKg: 82, bodyFatPct: 28 },
      { measuredAt: "2026-12-01", weightKg: 79 },
    ]);
    expect(m?.bodyFatPct).toBeNull();
    expect(m?.bodyFatMeasuredAt).toBeNull();
  });

  it("aynı gün birden fazla ölçümde son girileni seçer", () => {
    const m = selectClinicalMeasurement([
      { measuredAt: "2026-12-01", createdAt: "2026-12-01T08:00:00Z", weightKg: 80 },
      { measuredAt: "2026-12-01", createdAt: "2026-12-01T19:00:00Z", weightKg: 81, bodyFatKg: 20 },
    ]);
    expect(m).toMatchObject({ weightKg: 81, bodyFatKg: 20 });
  });
});

describe("UpdateClientProfileInputSchema", () => {
  it("demografik alanları kabul eder, null alanı temizlemek içindir", () => {
    const r = UpdateClientProfileInputSchema.parse({
      gender: "MALE",
      birthDate: "1990-04-02",
      heightCm: 181,
      activityLevel: "ACTIVE",
      goal: "MUSCLE_GAIN",
      phone: null,
    });
    expect(r.phone).toBeNull();
  });
  it("boş gövdeyi, gelecekteki doğum tarihini ve geçersiz enumları reddeder", () => {
    expect(UpdateClientProfileInputSchema.safeParse({}).success).toBe(false);
    expect(UpdateClientProfileInputSchema.safeParse({ birthDate: "2999-01-01" }).success).toBe(false);
    expect(UpdateClientProfileInputSchema.safeParse({ goal: "BULK" }).success).toBe(false);
    expect(UpdateClientProfileInputSchema.safeParse({ heightCm: 20 }).success).toBe(false);
  });
});
