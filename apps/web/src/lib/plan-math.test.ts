import { describe, expect, it } from "vitest";
import {
  draftItemName,
  effectiveGrams,
  mealTotals,
  rescaleMealTargets,
  planTotals,
  targetKcalGap,
  type DraftItem,
} from "./plan-math";

const item = (grams: number, per100g: DraftItem["food"]["per100g"]): DraftItem => ({
  key: String(grams),
  grams,
  portion: null,
  food: { foodId: "f", name: "F", displayLabel: "F", per100g, weightState: "RAW", requiresCooking: true },
});

describe("plan-math", () => {
  const chicken = { kcal: 120, protein: 22.5, carbs: 0, fat: 2.6, fiber: 0 };
  const rice = { kcal: 349, protein: 8.1, carbs: 77.1, fat: 0.6, fiber: 1.3 };

  it("öğün toplamını paylaşılan motorla hesaplar", () => {
    expect(mealTotals({ items: [item(150, chicken), item(60, rice)] })).toEqual({
      kcal: 389,
      protein: 38.7,
      carbs: 46.3,
      fat: 4.3,
      fiber: 0.8,
    });
  });

  it("0 gramlık kalemleri yok sayar ve planı toplar", () => {
    const meals = [{ items: [item(0, chicken)] }, { items: [item(100, chicken)] }];
    expect(planTotals(meals).kcal).toBe(120);
  });

  it("öğün hedefleri ile günlük hedef farkını verir", () => {
    expect(targetKcalGap([{ targetKcal: 500 }, { targetKcal: 700 }], 1850)).toBe(-650);
  });
});

describe("porsiyon", () => {
  const egg: DraftItem = {
    key: "e",
    grams: 0,
    portion: { key: "L", count: 2 },
    food: {
      foodId: "yumurta-butun-cig",
      name: "Yumurta (Bütün)",
      displayLabel: "Yumurta (Bütün) (Çiğ)",
      per100g: { kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5, fiber: 0 },
      weightState: "RAW",
      requiresCooking: true,
      unit: "Adet",
      portions: [{ key: "L", label: "L (≈ 50 g)", short: "L", grams: 50 }],
    },
  };
  it("adet × boyut gramını ve açık adı hesaplar", () => {
    expect(effectiveGrams(egg)).toBe(100);
    expect(draftItemName(egg)).toBe("2 Adet Yumurta (L · Çiğ)");
    expect(mealTotals({ items: [egg] }).kcal).toBe(143);
  });
});

describe("rescaleMealTargets", () => {
  it("öğün hedeflerini orantılı ölçekler, toplam yeni günlük hedefe eşittir", () => {
    const out = rescaleMealTargets(
      [{ targetKcal: 450 }, { targetKcal: 630 }, { targetKcal: 180 }, { targetKcal: 540 }],
      2153,
    );
    expect(out.reduce((s, m) => s + m.targetKcal, 0)).toBe(2153);
    expect(out[1]!.targetKcal).toBeGreaterThan(out[0]!.targetKcal);
    expect(out[2]!.targetKcal).toBe(Math.round((180 * 2153) / 1800));
  });
  it("hedefler 0 ise eşit paylaştırır", () => {
    const out = rescaleMealTargets([{ targetKcal: 0 }, { targetKcal: 0 }, { targetKcal: 0 }], 1000);
    expect(out.map((m) => m.targetKcal).reduce((a, b) => a + b, 0)).toBe(1000);
  });
});
