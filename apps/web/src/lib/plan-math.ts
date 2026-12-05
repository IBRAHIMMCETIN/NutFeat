import {
  calculateItemMacros,
  sumMacroTotals,
  type Food,
  type MacroTotals,
  type MealType,
} from "@nutfeat/shared";

export interface DraftItem {
  key: string;
  food: Pick<Food, "foodId" | "displayLabel" | "per100g" | "weightState" | "requiresCooking">;
  grams: number;
}

export interface DraftMeal {
  key: string;
  type: MealType;
  scheduledTime: string;
  targetKcal: number;
  note: string;
  items: DraftItem[];
}

/** Taslak öğün kalemlerinin anlık kalori/makrosu — API ile aynı deterministik motor (packages/shared). */
export function mealTotals(meal: Pick<DraftMeal, "items">): MacroTotals {
  return sumMacroTotals(
    meal.items.filter((i) => i.grams > 0).map((i) => calculateItemMacros(i.food.per100g, i.grams)),
  );
}

export function planTotals(meals: readonly Pick<DraftMeal, "items">[]): MacroTotals {
  return sumMacroTotals(meals.map(mealTotals));
}

/** Öğün hedeflerinin toplamı ile günlük kalori hedefi arasındaki fark. */
export function targetKcalGap(meals: readonly Pick<DraftMeal, "targetKcal">[], dailyKcal: number): number {
  return meals.reduce((sum, m) => sum + (Number.isFinite(m.targetKcal) ? m.targetKcal : 0), 0) - dailyKcal;
}

export const DEFAULT_MEAL_TIMES: Record<MealType, string> = {
  BREAKFAST: "08:30",
  SNACK_1: "11:00",
  LUNCH: "13:00",
  SNACK_2: "16:30",
  DINNER: "19:30",
  SNACK_3: "22:00",
};
