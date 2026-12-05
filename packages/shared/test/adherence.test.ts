import { describe, expect, it } from "vitest";
import {
  calculateAdherenceScore,
  calculateClinicAverageAdherence,
  calculateMacroProximityPct,
  calculateMealCompletionPct,
  calculateProximityPct,
} from "../src/index.js";

const targets = { kcal: 2000, protein: 100, carbs: 200, fat: 60 };
const consumed = { kcal: 1800, protein: 120, carbs: 180, fat: 60 };

describe("calculateMealCompletionPct", () => {
  it("min(1, girilen / planlanan) * 100", () => {
    expect(calculateMealCompletionPct(4, 5)).toBe(80);
    expect(calculateMealCompletionPct(0, 5)).toBe(0);
  });
  it("planlanandan fazla öğün %100 ile sınırlanır", () => {
    expect(calculateMealCompletionPct(7, 5)).toBe(100);
  });
  it("planlanan öğün 0 ise null (açık nokta kararı)", () => {
    expect(calculateMealCompletionPct(2, 0)).toBeNull();
  });
});

describe("calculateProximityPct", () => {
  it("hedefin altı ve üstü simetrik cezalandırılır", () => {
    expect(calculateProximityPct(1800, 2000)).toBeCloseTo(90);
    expect(calculateProximityPct(2200, 2000)).toBeCloseTo(90);
  });
  it("hedefin iki katı ve üstü 0'a sabitlenir", () => {
    expect(calculateProximityPct(4000, 2000)).toBe(0);
    expect(calculateProximityPct(5000, 2000)).toBe(0);
  });
  it("hiç tüketim yoksa 0", () => {
    expect(calculateProximityPct(0, 2000)).toBe(0);
  });
  it("hedef 0 veya negatifse null (açık nokta kararı)", () => {
    expect(calculateProximityPct(50, 0)).toBeNull();
    expect(calculateProximityPct(0, 0)).toBeNull();
    expect(calculateProximityPct(50, -10)).toBeNull();
  });
});

describe("calculateMacroProximityPct", () => {
  it("4 metriğin ortalaması", () => {
    // kcal 90, P 80, C 90, Y 100 → 90
    expect(calculateMacroProximityPct(consumed, targets)).toBeCloseTo(90);
  });
  it("hedefi 0 olan metrik ortalamaya girmez", () => {
    // kcal 90, P 80, C 90 → 86.67
    expect(calculateMacroProximityPct(consumed, { ...targets, fat: 0 })).toBeCloseTo(86.6667, 3);
  });
  it("hiç hedef yoksa null", () => {
    expect(calculateMacroProximityPct(consumed, { kcal: 0, protein: 0, carbs: 0, fat: 0 })).toBeNull();
  });
});

describe("calculateAdherenceScore", () => {
  it("round(0.40 * öğün + 0.60 * makro): 0.4*80 + 0.6*90 = 86", () => {
    expect(calculateAdherenceScore({ loggedMealsCount: 4, plannedMealsCount: 5, consumed, targets })).toEqual(
      {
        mealCompletionPct: 80,
        macroProximityPct: 90,
        adherencePct: 86,
      },
    );
  });

  it("yuvarlama yalnızca sonda yapılır", () => {
    // makro = 86.667 (yuvarlanmış 87) → 0.4*80 + 0.6*86.667 = 84.0 (yuvarlanmış bileşenle 84.2 olurdu)
    const r = calculateAdherenceScore({
      loggedMealsCount: 4,
      plannedMealsCount: 5,
      consumed,
      targets: { ...targets, fat: 0 },
    });
    expect(r.macroProximityPct).toBe(87);
    expect(r.adherencePct).toBe(84);
  });

  it("tam uyum %100, hiç giriş yoksa %0", () => {
    expect(
      calculateAdherenceScore({ loggedMealsCount: 5, plannedMealsCount: 5, consumed: targets, targets })
        .adherencePct,
    ).toBe(100);
    expect(
      calculateAdherenceScore({
        loggedMealsCount: 0,
        plannedMealsCount: 5,
        consumed: { kcal: 0, protein: 0, carbs: 0, fat: 0 },
        targets,
      }).adherencePct,
    ).toBe(0);
  });

  it("plan yoksa ağırlık makro bileşenine devredilir (açık nokta kararı)", () => {
    const r = calculateAdherenceScore({ loggedMealsCount: 2, plannedMealsCount: 0, consumed, targets });
    expect(r.mealCompletionPct).toBeNull();
    expect(r.adherencePct).toBe(90);
  });

  it("hedef yoksa ağırlık öğün bileşenine devredilir (açık nokta kararı)", () => {
    const zero = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    const r = calculateAdherenceScore({ loggedMealsCount: 4, plannedMealsCount: 5, consumed, targets: zero });
    expect(r.macroProximityPct).toBeNull();
    expect(r.adherencePct).toBe(80);
  });

  it("plan ve hedef yoksa skor null", () => {
    const zero = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    expect(
      calculateAdherenceScore({ loggedMealsCount: 0, plannedMealsCount: 0, consumed: zero, targets: zero }),
    ).toEqual({ mealCompletionPct: null, macroProximityPct: null, adherencePct: null });
  });
});

describe("calculateClinicAverageAdherence", () => {
  it("null değerleri atlayarak ortalama alır", () => {
    expect(calculateClinicAverageAdherence([86, 90, null, 75])).toBe(84);
  });
  it("hiç değer yoksa null", () => {
    expect(calculateClinicAverageAdherence([])).toBeNull();
    expect(calculateClinicAverageAdherence([null, undefined])).toBeNull();
  });
});
