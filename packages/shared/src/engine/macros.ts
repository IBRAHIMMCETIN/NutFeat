import type { MacroTotals, Per100g } from "../schemas/nutrition.js";
import { roundKcal, roundMacro } from "./rounding.js";

export const ZERO_MACROS: Readonly<MacroTotals> = Object.freeze({
  kcal: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  fiber: 0,
});

function assertValidGrams(grams: number): void {
  if (!Number.isFinite(grams) || grams < 0) {
    throw new RangeError(`Geçersiz gramaj: ${grams}`);
  }
}

/**
 * Tek bir besinin verilen gramajdaki değerleri: `(per100g * grams) / 100`.
 * Kalori tam sayı, makrolar 1 ondalık yuvarlanır.
 */
export function calculateItemMacros(per100g: Per100g, grams: number): MacroTotals {
  assertValidGrams(grams);
  const scale = (v: number) => (v * grams) / 100;
  return {
    kcal: roundKcal(scale(per100g.kcal)),
    protein: roundMacro(scale(per100g.protein)),
    carbs: roundMacro(scale(per100g.carbs)),
    fat: roundMacro(scale(per100g.fat)),
    fiber: roundMacro(scale(per100g.fiber ?? 0)),
  };
}

/**
 * Yuvarlanmış kalem değerlerini toplar. Kayan nokta gürültüsünü (0.1 + 0.2) temizlemek için
 * toplam da aynı kurala göre yeniden yuvarlanır.
 */
export function sumMacroTotals(list: readonly MacroTotals[]): MacroTotals {
  const total = list.reduce(
    (acc, m) => ({
      kcal: acc.kcal + m.kcal,
      protein: acc.protein + m.protein,
      carbs: acc.carbs + m.carbs,
      fat: acc.fat + m.fat,
      fiber: acc.fiber + m.fiber,
    }),
    { ...ZERO_MACROS },
  );
  return {
    kcal: roundKcal(total.kcal),
    protein: roundMacro(total.protein),
    carbs: roundMacro(total.carbs),
    fat: roundMacro(total.fat),
    fiber: roundMacro(total.fiber),
  };
}

export interface MealItemInput {
  per100g: Per100g;
  grams: number;
}

export type CalculatedMealItem<T extends MealItemInput> = Omit<T, "per100g"> & MacroTotals;

export interface MealMacrosResult<T extends MealItemInput> {
  items: CalculatedMealItem<T>[];
  totals: MacroTotals;
}

/**
 * Bir öğündeki tüm kalemlerin kalori & makrolarını ve öğün toplamını hesaplar.
 * Kalemlerdeki ek alanlar (foodId, name, grams…) korunur, `per100g` çıkarılır;
 * böylece sonuç doğrudan `MealLogItem` olarak saklanabilir.
 */
export function calculateMealMacros<T extends MealItemInput>(items: readonly T[]): MealMacrosResult<T> {
  const calculated = items.map((item) => {
    const { per100g, ...rest } = item;
    return { ...rest, ...calculateItemMacros(per100g, item.grams) } as CalculatedMealItem<T>;
  });
  return { items: calculated, totals: sumMacroTotals(calculated) };
}
