import {
  calculateItemMacros,
  sumMacroTotals,
  type Food,
  type MacroTotals,
  type PlannedMeal,
} from "@nutfeat/shared";
import { AppError } from "../../shared/errors.js";

/** Bilinmeyen besin kimliklerini tek hatada raporlar. */
export function assertFoodsResolved(foodIds: readonly string[], foods: Map<string, Food>): void {
  const missing = [...new Set(foodIds)].filter((id) => !foods.has(id));
  if (missing.length > 0) {
    throw new AppError(400, "UNKNOWN_FOOD", "Besin kataloğunda bulunamayan besin seçildi", {
      details: missing.map((id) => ({ path: "foodId", message: id })),
    });
  }
}

/**
 * Diyet planı öğünlerine sunucu tarafında kalori & makro ekler (deterministik motor).
 * İstemcinin gönderdiği `macros`/`totals` değerleri her zaman yok sayılır ve yeniden hesaplanır.
 */
export function enrichPlannedMeals(meals: readonly PlannedMeal[], foods: Map<string, Food>): PlannedMeal[] {
  return meals.map((meal) => {
    const items: PlannedMeal["items"] = meal.items.map(({ macros: _ignored, ...item }) => {
      const food = item.foodId ? foods.get(item.foodId) : undefined;
      return food ? { ...item, macros: calculateItemMacros(food.per100g, item.grams) } : item;
    });
    const withMacros = items.map((i) => i.macros).filter((m): m is MacroTotals => !!m);
    const { totals: _oldTotals, ...rest } = meal;
    return { ...rest, items, ...(withMacros.length > 0 ? { totals: sumMacroTotals(withMacros) } : {}) };
  });
}
