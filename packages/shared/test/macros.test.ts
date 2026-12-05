import { describe, expect, it } from "vitest";
import { calculateItemMacros, calculateMealMacros, sumMacroTotals } from "../src/index.js";

const salmon = { kcal: 208, protein: 20.4, carbs: 0, fat: 13.4 };
const avocado = { kcal: 160, protein: 2, carbs: 8.5, fat: 14.7, fiber: 6.7 };
const greens = { kcal: 15, protein: 1.4, carbs: 2.9, fat: 0.2, fiber: 1.3 };

describe("calculateItemMacros", () => {
  it("(per100g * grams) / 100 uygular; kaloriyi tam sayıya, makroları 1 ondalığa yuvarlar", () => {
    expect(calculateItemMacros(avocado, 60)).toEqual({
      kcal: 96,
      protein: 1.2,
      carbs: 5.1,
      fat: 8.8,
      fiber: 4,
    });
    expect(calculateItemMacros(greens, 80)).toEqual({
      kcal: 12,
      protein: 1.1,
      carbs: 2.3,
      fat: 0.2,
      fiber: 1,
    });
  });

  it("lif tanımsızsa 0 kabul eder", () => {
    expect(calculateItemMacros(salmon, 150)).toEqual({
      kcal: 312,
      protein: 30.6,
      carbs: 0,
      fat: 20.1,
      fiber: 0,
    });
  });

  it("0 gram için sıfır döner", () => {
    expect(calculateItemMacros(salmon, 0)).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
  });

  it("negatif veya sonlu olmayan gramajı reddeder", () => {
    expect(() => calculateItemMacros(salmon, -1)).toThrow(RangeError);
    expect(() => calculateItemMacros(salmon, Number.NaN)).toThrow(RangeError);
    expect(() => calculateItemMacros(salmon, Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it("kalori .5 değerini yukarı yuvarlar", () => {
    expect(calculateItemMacros({ kcal: 101, protein: 0, carbs: 0, fat: 0 }, 50).kcal).toBe(51);
  });
});

describe("sumMacroTotals", () => {
  it("kayan nokta gürültüsünü temizler (0.1 + 0.2 = 0.3)", () => {
    const a = calculateItemMacros({ kcal: 0, protein: 1, carbs: 0, fat: 0 }, 10);
    const b = calculateItemMacros({ kcal: 0, protein: 1, carbs: 0, fat: 0 }, 20);
    expect(sumMacroTotals([a, b]).protein).toBe(0.3);
  });

  it("boş liste için sıfır döner", () => {
    expect(sumMacroTotals([])).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
  });
});

describe("calculateMealMacros", () => {
  it("örnek öğün: somon 150g + avokado 60g + yeşillik 80g", () => {
    const result = calculateMealMacros([
      { foodId: "salmon", name: "Izgara Somon", per100g: salmon, grams: 150 },
      { foodId: "avocado", name: "Avokado", per100g: avocado, grams: 60 },
      { foodId: "greens", name: "Yeşillik", per100g: greens, grams: 80 },
    ]);
    expect(result.totals).toEqual({ kcal: 420, protein: 32.9, carbs: 7.4, fat: 29.1, fiber: 5 });
    expect(result.items[0]).toEqual({
      foodId: "salmon",
      name: "Izgara Somon",
      grams: 150,
      kcal: 312,
      protein: 30.6,
      carbs: 0,
      fat: 20.1,
      fiber: 0,
    });
    expect(result.items[0]).not.toHaveProperty("per100g");
  });

  it("aynı girdiye her zaman aynı sonucu verir (deterministik)", () => {
    const items = [{ per100g: avocado, grams: 73 }];
    expect(calculateMealMacros(items)).toEqual(calculateMealMacros(items));
  });
});
