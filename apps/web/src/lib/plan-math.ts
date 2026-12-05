import {
  calculateItemMacros,
  formatPortionItemName,
  portionGrams,
  portionUnitOf,
  sumMacroTotals,
  type Food,
  type MacroTotals,
  type MealType,
} from "@nutfeat/shared";

export type DraftFood = Pick<
  Food,
  | "foodId"
  | "name"
  | "displayLabel"
  | "per100g"
  | "weightState"
  | "requiresCooking"
  | "portions"
  | "unit"
  | "measure"
>;

export interface DraftItem {
  key: string;
  food: DraftFood;
  /** Gram girişi (porsiyon seçiliyse yok sayılır). */
  grams: number;
  /** Adet + boyut seçimi; null ise gram modu. */
  portion: { key: string; count: number } | null;
}

/** Kalemin etkin gramı: porsiyon seçildiyse adet × porsiyon gramı (sunucuyla aynı kural). */
export function effectiveGrams(item: Pick<DraftItem, "food" | "grams" | "portion">): number {
  if (item.portion) {
    const option = item.food.portions?.find((p) => p.key === item.portion!.key);
    return option ? portionGrams(option, item.portion.count) : 0;
  }
  return item.grams;
}

/** Listelerde görünen ad: "2 Adet Yumurta (L · Çiğ)" veya besin etiketi. */
export function draftItemName(item: Pick<DraftItem, "food" | "portion">): string {
  if (!item.portion) return item.food.displayLabel;
  const option = item.food.portions?.find((p) => p.key === item.portion!.key);
  if (!option) return item.food.displayLabel;
  return formatPortionItemName(item.food, {
    count: item.portion.count,
    short: option.short,
    unit: portionUnitOf(item.food, option),
  });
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
    meal.items
      .map((i) => ({ i, g: effectiveGrams(i) }))
      .filter(({ g }) => g > 0)
      .map(({ i, g }) => calculateItemMacros(i.food.per100g, g)),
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
