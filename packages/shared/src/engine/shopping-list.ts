/**
 * Haftalık alışveriş listesi motoru (saf fonksiyonlar).
 * Aktif plandaki günlük öğün besinleri besin bazında toplanır, gün sayısıyla (varsayılan 7) çarpılır
 * ve katalog kategorisine göre gruplanır. Adet/porsiyonla yazılan kalemlerde adet toplamı da verilir.
 */
import { FoodUnitSchema, type FoodMeasure, type FoodUnit } from "../schemas/portion.js";
import { FOOD_CATEGORIES, FOOD_CATEGORY_LABELS_TR, type FoodCategory } from "../schemas/nutrition.js";

export interface ShoppingPlanItem {
  foodId?: string | undefined;
  name: string;
  grams: number;
  measure?: FoodMeasure | undefined;
  portion?: { count: number; unit?: FoodUnit | undefined } | undefined;
}

export interface ShoppingPlanLike {
  meals: readonly { items: readonly ShoppingPlanItem[] }[];
}

export interface ShoppingListItem {
  key: string;
  foodId: string | null;
  name: string;
  measure: FoodMeasure;
  /** Günlük toplam miktar (g veya ml). */
  dailyAmount: number;
  /** Dönem (varsayılan 7 gün) toplam miktar, tam sayıya yuvarlanmış (g veya ml). */
  totalAmount: number;
  /** Tüm kalemler aynı sayım birimiyle yazıldıysa dönem toplam adedi (ör. 14 Adet yumurta). */
  totalCount: { count: number; unit: FoodUnit } | null;
}

export type ShoppingCategory = FoodCategory;

export interface ShoppingListGroup {
  category: ShoppingCategory;
  label: string;
  items: ShoppingListItem[];
}

export interface ShoppingList {
  days: number;
  groups: ShoppingListGroup[];
  itemCount: number;
}

const normalize = (s: string) => s.trim().toLocaleLowerCase("tr-TR").replace(/\s+/g, " ");
const round1 = (n: number) => Math.round(n * 10) / 10;
const UNIT_PREFIX = new RegExp(
  String.raw`^\d+(?:[.,]\d+)?\s+(?:${FoodUnitSchema.options.join("|")})\s+`,
  "u",
);

/** Plan kalemi adından adet önekini atar: "2 Adet Yumurta (L)" → "Yumurta (L)". */
export function shoppingItemName(name: string): string {
  const trimmed = name.trim();
  return trimmed.replace(UNIT_PREFIX, "") || trimmed;
}

const PORTION_IN_NAME = new RegExp(
  String.raw`(?:^|\s|\()\d+(?:[.,]\d+)?\s*(?:${FoodUnitSchema.options.join("|")})(?=\s|\)|$)`,
  "iu",
);

/** Besin adı zaten adet/porsiyon bilgisi taşıyor mu: "1 Adet Muz (Orta)", "8 Adet Fındık" → true. */
export function nameHasPortion(name: string): boolean {
  return PORTION_IN_NAME.test(name);
}

export function buildWeeklyShoppingList(
  plan: ShoppingPlanLike,
  options: {
    days?: number;
    categoryOf?: (foodId: string) => FoodCategory | undefined;
    /** Katalogdaki sade besin adı (ör. "Yumurta"); verilmezse plan kalemi adı kullanılır. */
    nameOf?: (foodId: string) => string | undefined;
  } = {},
): ShoppingList {
  const days = options.days ?? 7;
  type Acc = {
    item: Omit<ShoppingListItem, "totalAmount" | "totalCount">;
    count: number;
    unit: FoodUnit | null;
    countable: boolean;
  };
  const acc = new Map<string, Acc>();

  for (const meal of plan.meals) {
    for (const it of meal.items) {
      if (!(it.grams > 0)) continue;
      const measure: FoodMeasure = it.measure ?? "g";
      const name = (it.foodId && options.nameOf?.(it.foodId)) || shoppingItemName(it.name);
      const key = `${it.foodId ? `id:${it.foodId}` : `n:${normalize(name)}`}|${measure}`;
      let entry = acc.get(key);
      if (!entry) {
        entry = {
          item: { key, foodId: it.foodId ?? null, name, measure, dailyAmount: 0 },
          count: 0,
          unit: it.portion?.unit ?? null,
          countable: true,
        };
        acc.set(key, entry);
      }
      entry.item.dailyAmount += it.grams;
      const unit = it.portion?.unit ?? null;
      if (it.portion && unit && entry.countable && (entry.unit === null || entry.unit === unit)) {
        entry.unit = unit;
        entry.count += it.portion.count;
      } else {
        entry.countable = false;
      }
    }
  }

  const byCategory = new Map<ShoppingCategory, ShoppingListItem[]>();
  for (const { item, count, unit, countable } of acc.values()) {
    const category: ShoppingCategory = (item.foodId && options.categoryOf?.(item.foodId)) || "OTHER";
    const full: ShoppingListItem = {
      ...item,
      dailyAmount: round1(item.dailyAmount),
      totalAmount: Math.round(item.dailyAmount * days),
      totalCount: countable && unit && count > 0 ? { count: round1(count * days), unit } : null,
    };
    const list = byCategory.get(category) ?? [];
    list.push(full);
    byCategory.set(category, list);
  }

  // Katalogda "OTHER" zaten son kategori; eşleşmeyen kalemler de oraya düşer.
  const order: readonly ShoppingCategory[] = FOOD_CATEGORIES;
  const groups = order
    .filter((c) => byCategory.has(c))
    .map((category) => ({
      category,
      label: FOOD_CATEGORY_LABELS_TR[category],
      items: byCategory.get(category)!.sort((a, b) => a.name.localeCompare(b.name, "tr")),
    }));
  return { days, groups, itemCount: acc.size };
}

const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

/** Miktar metni: 1000 ve üstü kg / L'ye çevrilir (ör. `1,4 kg`, `350 g`, `2,1 L`). */
export function formatShoppingAmount(amount: number, measure: FoodMeasure): string {
  if (amount >= 1000) return `${nf1.format(Math.round(amount / 100) / 10)} ${measure === "ml" ? "L" : "kg"}`;
  return `${nf1.format(Math.round(amount))} ${measure}`;
}

/** Ortalama bir yumurtanın kabuksuz ağırlığı; gramla yazılan yumurtada adet tahmini için baz alınır. */
export const EGG_GRAMS = 60;
const isEgg = (name: string) => /yumurta/iu.test(name) && !/(tozu|makarna|erişte)/iu.test(name);

/**
 * Bir kalemin tam miktar metni: `14 Adet (≈ 700 g)` veya `1,4 kg`. Yumurta gramla yazıldıysa
 * yaklaşık adet de eklenir (1 yumurta = 60 g): `18 Adet (≈ 1,1 kg)`.
 */
export function formatShoppingItemAmount(item: ShoppingListItem): string {
  const amount = formatShoppingAmount(item.totalAmount, item.measure);
  if (item.totalCount) return `${nf1.format(item.totalCount.count)} ${item.totalCount.unit} (≈ ${amount})`;
  if (item.measure === "g" && isEgg(item.name)) {
    const count = Math.max(1, Math.round(item.totalAmount / EGG_GRAMS));
    return `${nf1.format(count)} Adet (≈ ${amount})`;
  }
  return amount;
}

/** Panoya kopyalanacak düz metin liste. */
export function shoppingListToText(list: ShoppingList, title = "Haftalık Alışveriş Listesi"): string {
  const lines = [`${title} (${list.days} gün)`];
  for (const g of list.groups) {
    lines.push("", g.label.toLocaleUpperCase("tr-TR"));
    for (const item of g.items) lines.push(`• ${item.name} — ${formatShoppingItemAmount(item)}`);
  }
  return lines.join("\n");
}
