import {
  COOK_REQUIRED_CATEGORIES,
  FoodSchema,
  buildFoodDisplayLabel,
  keys,
  normalizeFoodName,
  type CreateFoodInput,
  type Food,
  type FoodScopeKey,
  type FoodSeedEntry,
} from "@nutfeat/shared";
import type { Db, Item, Page } from "../../shared/db/dynamo.js";

/** Kapsam anahtarı: global katalog için `GLOBAL`, kiracı besinleri için `TENANT#<tenantId>`. */
export const scopeKeyOf = (tenantId?: string): FoodScopeKey => keys.foodScopeKey(tenantId);

/** Domain besin nesnesini single-table kaydına çevirir (PK/SK + arama için GSI1). */
export function toFoodItem(food: Food, scopeKey: FoodScopeKey, now: string): Item {
  return {
    ...keys.food(scopeKey, food.foodId),
    GSI1PK: keys.gsi1.foodSearch(scopeKey),
    GSI1SK: keys.gsi1.foodSearchSk(food.normalizedName, food.foodId),
    entity: "FOOD",
    ...food,
    createdAt: now,
    updatedAt: now,
  };
}

/** Kayıttan anahtar alanlarını ayıklayıp doğrulanmış domain nesnesi döner. */
export function fromFoodItem(item: Item): Food {
  return FoodSchema.parse(item);
}

export function foodFromSeed(entry: FoodSeedEntry): Food {
  return {
    foodId: entry.foodId,
    scope: "GLOBAL",
    name: entry.name,
    displayLabel: entry.displayLabel,
    normalizedName: normalizeFoodName(entry.name),
    category: entry.category,
    weightState: entry.weightState,
    requiresCooking: entry.requiresCooking,
    per100g: entry.per100g,
    ...(entry.defaultServingG !== undefined ? { defaultServingG: entry.defaultServingG } : {}),
    source: entry.source,
    ...(entry.unit ? { unit: entry.unit } : {}),
    ...(entry.portions ? { portions: entry.portions } : {}),
  };
}

export function foodFromInput(input: CreateFoodInput, foodId: string): Food {
  const requiresCooking = input.requiresCooking ?? COOK_REQUIRED_CATEGORIES.has(input.category);
  return {
    foodId,
    scope: "TENANT",
    name: input.name,
    displayLabel: buildFoodDisplayLabel({
      name: input.name,
      weightState: input.weightState,
      requiresCooking,
    }),
    normalizedName: normalizeFoodName(input.name),
    category: input.category,
    weightState: input.weightState,
    requiresCooking,
    per100g: input.per100g,
    ...(input.defaultServingG !== undefined ? { defaultServingG: input.defaultServingG } : {}),
  };
}

export class FoodsRepository {
  constructor(private readonly db: Db) {}

  /** Ad önekine göre arama (GSI1: FOOD_SEARCH#<scope>, begins_with normalizedName). */
  async searchByPrefix(scopeKey: FoodScopeKey, normalizedPrefix: string, limit: number): Promise<Food[]> {
    const page = await this.db.query({
      index: "GSI1",
      partition: keys.gsi1.foodSearch(scopeKey),
      sortKey: { beginsWith: normalizedPrefix },
      limit,
    });
    return page.items.map(fromFoodItem);
  }

  /** Kapsamdaki besinleri ada göre sıralı, sayfalı listeler (katalog görünümü). */
  async list(scopeKey: FoodScopeKey, limit: number, cursor?: string): Promise<Page<Food>> {
    const page = await this.db.query({
      index: "GSI1",
      partition: keys.gsi1.foodSearch(scopeKey),
      limit,
      cursor: cursor ?? null,
    });
    return { items: page.items.map(fromFoodItem), nextCursor: page.nextCursor };
  }

  /**
   * foodId listesini kiracı + global katalogdan çözer (kiracı besini aynı id'li global besine baskın gelir).
   * Kiracı her zaman JWT'den gelir; başka kiracının özel besinine erişilemez.
   */
  async resolveMany(tenantId: string | undefined, foodIds: readonly string[]): Promise<Map<string, Food>> {
    const ids = [...new Set(foodIds)];
    if (ids.length === 0) return new Map();
    const scopes: FoodScopeKey[] = [scopeKeyOf(undefined), ...(tenantId ? [scopeKeyOf(tenantId)] : [])];
    const items = await this.db.batchGet(scopes.flatMap((s) => ids.map((id) => keys.food(s, id))));
    const result = new Map<string, Food>();
    const foods = items
      .map(fromFoodItem)
      .sort((a, b) => Number(a.scope === "TENANT") - Number(b.scope === "TENANT"));
    for (const food of foods) result.set(food.foodId, food);
    return result;
  }

  async get(scopeKey: FoodScopeKey, foodId: string): Promise<Food | null> {
    const item = await this.db.get(keys.food(scopeKey, foodId));
    return item ? fromFoodItem(item) : null;
  }

  async create(food: Food, scopeKey: FoodScopeKey, now: string): Promise<void> {
    await this.db.put(toFoodItem(food, scopeKey, now), {
      ConditionExpression: "attribute_not_exists(PK)",
    });
  }
}
