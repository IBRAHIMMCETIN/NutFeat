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
]);
export type FoodUnit = z.infer<typeof FoodUnitSchema>;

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
