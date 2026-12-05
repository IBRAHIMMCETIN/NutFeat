import {
  calculateItemMacros,
  formatPortionItemName,
  portionGrams,
  portionUnitOf,
  sumMacroTotals,
  type Food,
  type MacroTotals,
  type PlannedMeal,
  type PortionRef,
  type PortionSnapshot,
} from "@nutfeat/shared";
import { AppError, badRequest } from "../../shared/errors.js";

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
 * Kalemin gramajını ve görünen adını çözer. Porsiyon (adet + boyut) seçildiyse gram, katalogdaki
 * porsiyon gramından sunucuda hesaplanır ("2 Adet Yumurta (L · Çiğ)"); istemcinin gramı yok sayılır.
 */
export function resolveItemAmount(
  food: Food,
  item: { grams?: number | undefined; portion?: PortionRef | PortionSnapshot | undefined },
): { name: string; grams: number; portion?: PortionSnapshot; measure?: "ml" } {
  const measure = food.measure === "ml" ? { measure: "ml" as const } : {};
  if (item.portion) {
    const option = food.portions?.find((p) => p.key === item.portion!.key);
    if (!option) throw badRequest(`"${food.name}" için "${item.portion.key}" porsiyonu tanımlı değil`);
    const snapshot: PortionSnapshot = {
      key: option.key,
      count: item.portion.count,
      short: option.short,
      unit: portionUnitOf(food, option),
      gramsPerUnit: option.grams,
    };
    return {
      name: formatPortionItemName(food, snapshot),
      grams: portionGrams(option, item.portion.count),
      portion: snapshot,
      ...measure,
    };
  }
  if (item.grams === undefined) throw badRequest("Gramaj veya adet seçilmeli");
  return { name: food.displayLabel, grams: item.grams, ...measure };
}

/**
 * Diyet planı öğünlerine sunucu tarafında kalori & makro ekler (deterministik motor).
 * İstemcinin gönderdiği `macros`/`totals` değerleri her zaman yok sayılır ve yeniden hesaplanır.
 */
export function enrichPlannedMeals(meals: readonly PlannedMeal[], foods: Map<string, Food>): PlannedMeal[] {
  return meals.map((meal) => {
    const items: PlannedMeal["items"] = meal.items.map(({ macros: _ignored, ...item }) => {
      const food = item.foodId ? foods.get(item.foodId) : undefined;
      if (!food) {
        const { portion: _p, measure: _m, ...rest } = item;
        return rest;
      }
      const resolved = resolveItemAmount(food, item);
      const { portion: _old, measure: _oldMeasure, ...rest } = item;
      return {
        ...rest,
        name: resolved.name,
        grams: resolved.grams,
        ...(resolved.portion ? { portion: resolved.portion } : {}),
        ...(resolved.measure ? { measure: resolved.measure } : {}),
        macros: calculateItemMacros(food.per100g, resolved.grams),
      };
    });
    const withMacros = items.map((i) => i.macros).filter((m): m is MacroTotals => !!m);
    const { totals: _oldTotals, ...rest } = meal;
    return { ...rest, items, ...(withMacros.length > 0 ? { totals: sumMacroTotals(withMacros) } : {}) };
  });
}
