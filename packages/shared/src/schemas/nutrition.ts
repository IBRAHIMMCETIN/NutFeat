import { z } from "zod";
import { IdSchema } from "./common.js";
import { FoodMeasureSchema, FoodUnitSchema, PortionSchema } from "./portion.js";

const nonNeg = z.number().finite().nonnegative();

/** Besinin 100 g başına değerleri. */
export const Per100gSchema = z.object({
  kcal: nonNeg.max(900),
  protein: nonNeg.max(100),
  carbs: nonNeg.max(100),
  fat: nonNeg.max(100),
  fiber: nonNeg.max(100).optional(),
});
export type Per100g = z.infer<typeof Per100gSchema>;

/** Hesaplanmış kalori & makro değerleri (kcal tam sayı, makrolar 1 ondalık). */
export const MacroTotalsSchema = z.object({
  kcal: z.number().int().nonnegative(),
  protein: nonNeg,
  carbs: nonNeg,
  fat: nonNeg,
  fiber: nonNeg,
});
export type MacroTotals = z.infer<typeof MacroTotalsSchema>;

/** Diyetisyenin danışan için tanımladığı günlük hedefler. */
export const DailyTargetsSchema = z.object({
  kcal: z.number().int().nonnegative().max(10000),
  protein: nonNeg.max(1000),
  carbs: nonNeg.max(1500),
  fat: nonNeg.max(1000),
  fiber: nonNeg.max(200).optional(),
  waterMl: z.number().int().nonnegative().max(10000),
  sleepHours: z.number().nonnegative().max(24).optional(),
  /** Günlük adım hedefi (`targetSteps`); girilmezse `DEFAULT_STEPS_TARGET` (8.000). */
  steps: z.number().int().nonnegative().max(100000).optional(),
});
export type DailyTargets = z.infer<typeof DailyTargetsSchema>;

export const FOOD_SCOPES = ["GLOBAL", "TENANT"] as const;
export const FoodScopeSchema = z.enum(FOOD_SCOPES);
export type FoodScope = z.infer<typeof FoodScopeSchema>;

/**
 * Besin değerlerinin hangi ağırlığa göre verildiği.
 * NutFeat standardı: pişirilmesi gereken besinler **çiğ (RAW)** 100 g değerleriyle tutulur; danışan
 * gramajı tartarken pişmemiş ağırlığı girer. Hazır tüketilen besinler (meyve, süt ürünü, kuruyemiş,
 * ekmek…) satın alındığı/tüketildiği hâliyle yine `RAW` sayılır.
 */
export const WEIGHT_STATES = ["RAW", "COOKED"] as const;
export const WeightStateSchema = z.enum(WEIGHT_STATES);
export type WeightState = z.infer<typeof WeightStateSchema>;

export const FOOD_CATEGORIES = [
  "RED_MEAT",
  "POULTRY",
  "FISH_SEAFOOD",
  "EGG",
  "LEGUME",
  "GRAIN",
  "VEGETABLE",
  "FRUIT",
  "DAIRY",
  "CHEESE",
  "NUTS_SEEDS",
  "BREAD_BAKERY",
  "FAT_OIL",
  "SWEETENER_SPREAD",
  "PROCESSED_MEAT",
  "FAST_FOOD",
  "PACKAGED_SWEET",
  "ALCOHOL",
  "CONDIMENT",
  "BEVERAGE",
  "SUPPLEMENT",
  "SOUP",
  "MAIN_DISH",
  "VEGETABLE_DISH",
  "RICE_PASTA",
  "PASTRY",
  "BREAKFAST",
  "SALAD_MEZE",
  "DESSERT",
  "SPORTS_NUTRITION",
  "OTHER",
] as const;
export const FoodCategorySchema = z.enum(FOOD_CATEGORIES);
export type FoodCategory = z.infer<typeof FoodCategorySchema>;

export const FOOD_CATEGORY_LABELS_TR: Record<FoodCategory, string> = {
  RED_MEAT: "Kırmızı Et & Şarküteri",
  POULTRY: "Tavuk & Hindi",
  FISH_SEAFOOD: "Balık & Deniz Ürünleri",
  EGG: "Yumurta",
  LEGUME: "Baklagiller",
  GRAIN: "Tahıllar & Makarna",
  VEGETABLE: "Sebzeler",
  FRUIT: "Meyveler",
  DAIRY: "Süt & Süt Ürünleri",
  CHEESE: "Peynirler",
  NUTS_SEEDS: "Kuruyemiş & Tohumlar",
  BREAD_BAKERY: "Ekmek & Unlu Mamuller",
  FAT_OIL: "Yağlar",
  SWEETENER_SPREAD: "Tatlandırıcı & Sürülebilir",
  PROCESSED_MEAT: "İşlenmiş Et & Şarküteri",
  FAST_FOOD: "Fast-food & Sokak Lezzetleri",
  PACKAGED_SWEET: "Paketli Atıştırmalık & Pastane",
  ALCOHOL: "Alkollü İçecekler",
  CONDIMENT: "Sos & Çeşni",
  BEVERAGE: "İçecekler",
  SUPPLEMENT: "Takviye Bazlı",
  SOUP: "Çorbalar",
  MAIN_DISH: "Et, Tavuk & Balık Yemekleri",
  VEGETABLE_DISH: "Sebze, Zeytinyağlı & Baklagil Yemekleri",
  RICE_PASTA: "Pilav, Makarna & Mantı",
  PASTRY: "Börek, Pide & Hamur İşleri",
  BREAKFAST: "Kahvaltılık & Yumurta Yemekleri",
  SALAD_MEZE: "Salata & Mezeler",
  DESSERT: "Tatlı, Pastane & Dondurma",
  SPORTS_NUTRITION: "Sporcu Beslenmesi",
  OTHER: "Diğer",
};

/** Çiğ tartılması gereken (pişirilerek tüketilen) kategoriler: adlarında `(Çiğ)` ibaresi bulunur. */
export const COOK_REQUIRED_CATEGORIES: ReadonlySet<FoodCategory> = new Set<FoodCategory>([
  "RED_MEAT",
  "POULTRY",
  "FISH_SEAFOOD",
  "EGG",
  "LEGUME",
  "GRAIN",
  "VEGETABLE",
]);

/**
 * Arayüzde gösterilecek etiket: pişirilmesi gereken çiğ besin → `"Tavuk Göğsü (Çiğ)"`,
 * pişmiş değerli besin → `"Pilav (Pişmiş)"`, hazır besin → adın kendisi.
 */
export function buildFoodDisplayLabel(input: {
  name: string;
  weightState: WeightState;
  requiresCooking: boolean;
}): string {
  const name = input.name.trim();
  if (input.weightState === "COOKED") return `${name} (Pişmiş)`;
  return input.requiresCooking ? `${name} (Çiğ)` : name;
}

export const FoodSchema = z.object({
  foodId: IdSchema,
  scope: FoodScopeSchema,
  name: z.string().trim().min(1).max(120),
  displayLabel: z.string().trim().min(1).max(140),
  normalizedName: z.string().min(1).max(120),
  category: FoodCategorySchema,
  weightState: WeightStateSchema,
  requiresCooking: z.boolean(),
  per100g: Per100gSchema,
  defaultServingG: z.number().positive().max(2000).optional(),
  source: z.string().trim().max(60).optional(),
  /** Adetli tüketilen besinler için birim ve porsiyon seçenekleri. */
  unit: FoodUnitSchema.optional(),
  /** İçecek ve çorbalarda "ml" (değerler 100 ml içindir). */
  measure: FoodMeasureSchema.optional(),
  portions: z.array(PortionSchema).max(6).optional(),
  /** Super Admin pasife aldıysa `false`: aramada ve yeni planlarda görünmez. */
  active: z.boolean().optional(),
});
export type Food = z.infer<typeof FoodSchema>;

/** Seed dosyasındaki bir besin kaydı (global katalog). */
export const FoodSeedEntrySchema = z.object({
  foodId: IdSchema,
  name: z.string().trim().min(1).max(120),
  category: FoodCategorySchema,
  weightState: WeightStateSchema,
  requiresCooking: z.boolean(),
  displayLabel: z.string().trim().min(1).max(140),
  per100g: Per100gSchema,
  defaultServingG: z.number().positive().max(2000).optional(),
  source: z.string().trim().max(60),
  unit: FoodUnitSchema.optional(),
  measure: FoodMeasureSchema.optional(),
  portions: z.array(PortionSchema).max(6).optional(),
});
export type FoodSeedEntry = z.infer<typeof FoodSeedEntrySchema>;

/** `POST /api/foods` — kiracıya özel besin. tenantId gövdeden asla alınmaz. */
export const CreateFoodInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: FoodCategorySchema.default("OTHER"),
  weightState: WeightStateSchema.default("RAW"),
  /** Verilmezse kategoriden çıkarılır (et, tavuk, balık, yumurta, baklagil, tahıl, sebze → true). */
  requiresCooking: z.boolean().optional(),
  per100g: Per100gSchema,
  defaultServingG: z.number().positive().max(2000).optional(),
});
export type CreateFoodInput = z.infer<typeof CreateFoodInputSchema>;

/** `GET /api/foods` */
export const FoodSearchQuerySchema = z.object({
  q: z.string().trim().max(60).optional(),
  scope: FoodScopeSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().max(1024).optional(),
});
export type FoodSearchQuery = z.infer<typeof FoodSearchQuerySchema>;

/**
 * Arama için ad normalizasyonu: Türkçe karakterleri sadeleştirir, küçük harfe çevirir,
 * fazla boşlukları ve `#` ayırıcısını temizler (GSI1SK içinde kullanılır).
 */
export function normalizeFoodName(name: string): string {
  const map: Record<string, string> = {
    ç: "c",
    ğ: "g",
    ı: "i",
    İ: "i",
    ö: "o",
    ş: "s",
    ü: "u",
    â: "a",
    î: "i",
    û: "u",
  };
  return name
    .replace(/[çğıİöşüâîû]/g, (ch) => map[ch] ?? ch)
    .replace(/[ÇĞÖŞÜ]/g, (ch) => map[ch.toLocaleLowerCase("tr-TR")] ?? ch)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Türkçe karakter duyarsız, kelime bazlı besin araması (saf fonksiyon; API ve mock aynı motoru kullanır).
 * "cig kofte", "Çiğ Köfte", "köfte", "iskender" gibi sorgular adın herhangi bir kelimesinin başından eşleşir.
 * Sıralama: tam önek → tüm kelimeler kelime-başı eşleşmesi → içinde geçen; eşitlikte kısa ad önce.
 */
export function searchFoodsByName<T extends { name: string; normalizedName?: string }>(
  foods: readonly T[],
  query: string,
  limit: number,
): T[] {
  const q = normalizeFoodName(query);
  if (q === "") return [];
  const tokens = q.split(" ");
  const scored: { food: T; rank: number; name: string }[] = [];
  for (const food of foods) {
    const name = food.normalizedName ?? normalizeFoodName(food.name);
    const words = name.split(" ");
    let rank: number;
    if (name.startsWith(q)) rank = 0;
    else if (tokens.every((t) => words.some((w) => w.startsWith(t)))) rank = 1;
    else if (tokens.every((t) => name.includes(t))) rank = 2;
    else continue;
    scored.push({ food, rank, name });
  }
  scored.sort((a, b) => a.rank - b.rank || a.name.length - b.name.length || a.name.localeCompare(b.name));
  return scored.slice(0, limit).map((s) => s.food);
}
