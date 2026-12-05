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
    ...(entry.measure ? { measure: entry.measure } : {}),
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

/** Global katalog önbelleği (Lambda konteyneri başına; Db örneğine bağlı, testler birbirini etkilemez). */
const GLOBAL_CATALOG_TTL_MS = 3 * 60 * 1000;
const catalogCache = new WeakMap<Db, { at: number; foods: Food[] }>();

/** Super Admin katalog değişikliğinden sonra bu konteynerdeki önbelleği boşaltır (diğerleri ≤3 dk'da yenilenir). */
export function invalidateGlobalCatalog(db: Db): void {
  catalogCache.delete(db);
}

/** Aramada ve yeni planlarda yalnızca aktif besinler görünür. */
export const isActiveFood = (f: Food): boolean => f.active !== false;
/** Tam liste sorgusunun sayfa sınırı (100 × 30 = 3.000 besin). */
const MAX_CATALOG_PAGES = 30;

export class FoodsRepository {
  constructor(private readonly db: Db) {}

  /**
   * Bir kapsamdaki tüm besinleri GSI1 üzerinden sayfa sayfa okur (Scan yok; sayfa sınırlı).
   * Kelime bazlı, Türkçe karakter duyarsız arama bu liste üzerinde bellekte yapılır.
   */
  async listAll(scopeKey: FoodScopeKey, maxPages = MAX_CATALOG_PAGES): Promise<Food[]> {
    const foods: Food[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < maxPages; page++) {
      const res: Page<Item> = await this.db.query({
        index: "GSI1",
        partition: keys.gsi1.foodSearch(scopeKey),
        limit: 100,
        cursor,
      });
      foods.push(...res.items.map(fromFoodItem));
      cursor = res.nextCursor;
      if (!cursor) break;
    }
    return foods;
  }

  /** Global katalog (10 dk önbellekli). */
  async globalCatalog(now = Date.now()): Promise<Food[]> {
    const cached = catalogCache.get(this.db);
    if (cached && now - cached.at < GLOBAL_CATALOG_TTL_MS) return cached.foods;
    const foods = await this.listAll(scopeKeyOf(undefined));
    catalogCache.set(this.db, { at: now, foods });
    return foods;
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
