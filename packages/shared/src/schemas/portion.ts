import { z } from "zod";

/** Adetli tüketilen besinlerin sayım birimi. */
export const FoodUnitSchema = z.enum([
  "Adet",
  "Dilim",
  "Porsiyon",
  "Kadeh",
  "Kutu",
  "Şişe",
  "Bardak",
  "Kaşık",
  "Paket",
  "Kase",
  "Fincan",
  "Kupa",
  "Top",
  "Ölçek",
]);
export type FoodUnit = z.infer<typeof FoodUnitSchema>;

/** Besinin ölçü birimi: katı besinler gram, içecek ve çorbalar ml (1 ml ≈ 1 g kabul edilir). */
export const FoodMeasureSchema = z.enum(["g", "ml"]);
export type FoodMeasure = z.infer<typeof FoodMeasureSchema>;

/**
 * Katalogdaki porsiyon seçeneği: ör. yumurta `L` ≈ 50 g, elma `Orta` ≈ 180 g, ekmek `İnce Dilim` ≈ 20 g.
 * Gram değerleri yenilebilir kısım içindir ve besinin çiğ/hazır 100 g standardıyla aynı ağırlık durumundadır.
 */
export const PortionSchema = z.object({
  key: z.string().trim().min(1).max(20),
  /** Seçicide görünen etiket, ör. "L (≈ 50 g)". */
  label: z.string().trim().min(1).max(40),
  /** Listelerde parantez içinde görünen kısa ad, ör. "L"; tek seçenekli adetlerde boş bırakılabilir. */
  short: z.string().trim().max(20),
  grams: z.number().positive().max(1000),
  /** Porsiyonun kendi sayım birimi (ör. ayranda "Kutu"); verilmezse besinin birimi kullanılır. */
  unit: FoodUnitSchema.optional(),
});
export type Portion = z.infer<typeof PortionSchema>;

/** İstemcinin gönderdiği porsiyon seçimi (gram sunucuda katalogdan hesaplanır). */
export const PortionRefSchema = z.object({
  key: z.string().trim().min(1).max(20),
  count: z.number().positive().max(50),
});
export type PortionRef = z.infer<typeof PortionRefSchema>;

/** Kayda sabitlenen porsiyon bilgisi (katalog sonradan değişse de log bozulmaz). */
export const PortionSnapshotSchema = PortionRefSchema.extend({
  short: z.string().max(20),
  unit: FoodUnitSchema,
  gramsPerUnit: z.number().positive(),
});
export type PortionSnapshot = z.infer<typeof PortionSnapshotSchema>;

/** Porsiyonun sayım birimi: porsiyona özel birim → besinin birimi → "Adet". */
export function portionUnitOf(
  food: { unit?: FoodUnit | undefined },
  portion: { unit?: FoodUnit | undefined },
): FoodUnit {
  return portion.unit ?? food.unit ?? "Adet";
}

/** Besinin ölçü birimi (varsayılan gram). */
export function foodMeasureOf(food: { measure?: FoodMeasure | undefined }): FoodMeasure {
  return food.measure ?? "g";
}

/** Kalem miktarının birimi ("ml" veya "g"); eski kayıtlarda alan yoksa gram. */
export function measureLabel(item: { measure?: FoodMeasure | undefined } | null | undefined): FoodMeasure {
  return item?.measure ?? "g";
}

/** Miktar metni: içeceklerde "200 ml", katılarda "≈ 60 g". */
export function formatPortionAmount(grams: number, measure: FoodMeasure): string {
  return measure === "ml" ? `${grams} ml` : `≈ ${grams} g`;
}

/**
 * Seçicilerde görünen porsiyon etiketi: boyutlu porsiyonda "Adet · L (≈ 60 g)", "Bardak · Küçük (200 ml)";
 * tekil porsiyonda "1 Bardak (200 ml)", "1 Kutu (300 ml)".
 */
export function portionOptionLabel(
  food: { unit?: FoodUnit | undefined; measure?: FoodMeasure | undefined },
  portion: { short: string; grams: number; unit?: FoodUnit | undefined },
): string {
  const unit = portionUnitOf(food, portion);
  const amount = formatPortionAmount(portion.grams, foodMeasureOf(food));
  return portion.short ? `${unit} · ${portion.short} (${amount})` : `1 ${unit} (${amount})`;
}

/** Seed/katalog için porsiyonun kalıcı etiketi: "L (≈ 60 g)" veya "1 Bardak (200 ml)". */
export function buildPortionLabel(
  food: { unit?: FoodUnit | undefined; measure?: FoodMeasure | undefined },
  portion: { short: string; grams: number; unit?: FoodUnit | undefined },
): string {
  const amount = formatPortionAmount(portion.grams, foodMeasureOf(food));
  return portion.short ? `${portion.short} (${amount})` : `1 ${portionUnitOf(food, portion)} (${amount})`;
}

/** count × porsiyon gramı (1 ondalık). */
export function portionGrams(portion: Pick<Portion, "grams">, count: number): number {
  return Math.round(portion.grams * count * 10) / 10;
}

const countFmt = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

/**
 * Listelerde görünen açık etiket: "2 Adet Yumurta (L · Çiğ)", "1 Adet Elma (Orta)",
 * "2 Dilim Tam Buğday Ekmeği (İnce)", "5 Adet Yeşil Zeytin". Porsiyon yoksa besinin kendi etiketi.
 */
export function formatPortionItemName(
  food: { name: string; displayLabel: string; requiresCooking: boolean; weightState?: string },
  portion?: Pick<PortionSnapshot, "count" | "short" | "unit"> | null,
): string {
  if (!portion) return food.displayLabel;
  const tags = [
    portion.short,
    food.weightState === "COOKED" ? "Pişmiş" : food.requiresCooking ? "Çiğ" : "",
  ].filter((t) => t && t.trim() !== "");
  const base = food.name.replace(/\s*\((Bütün|Derisiz)\)$/u, "");
  return `${countFmt.format(portion.count)} ${portion.unit} ${base}${tags.length ? ` (${tags.join(" · ")})` : ""}`;
}
