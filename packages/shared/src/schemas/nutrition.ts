import { z } from "zod";
import { IdSchema, noteSchema } from "./common.js";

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
});
export type DailyTargets = z.infer<typeof DailyTargetsSchema>;

export const FOOD_SCOPES = ["GLOBAL", "TENANT"] as const;
export const FoodScopeSchema = z.enum(FOOD_SCOPES);
export type FoodScope = z.infer<typeof FoodScopeSchema>;

export const FoodSchema = z.object({
  foodId: IdSchema,
  scope: FoodScopeSchema,
  name: z.string().trim().min(1).max(120),
  normalizedName: z.string().min(1).max(120),
  category: z.string().trim().max(60).optional(),
  per100g: Per100gSchema,
  defaultServingG: z.number().positive().max(2000).optional(),
});
export type Food = z.infer<typeof FoodSchema>;

/** `POST /api/foods` — kiracıya özel besin. tenantId gövdeden asla alınmaz. */
export const CreateFoodInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().max(60).optional(),
  per100g: Per100gSchema,
  defaultServingG: z.number().positive().max(2000).optional(),
  note: noteSchema(300).optional(),
});
export type CreateFoodInput = z.infer<typeof CreateFoodInputSchema>;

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
    .replace(/#/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
