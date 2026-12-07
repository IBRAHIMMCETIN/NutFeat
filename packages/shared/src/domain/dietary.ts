import { z } from "zod";

/**
 * Danışanın beslenme tarzı (çoklu seçim). Hiçbiri seçilmemişse "Standart" kabul edilir.
 */
export const DIETARY_PREFERENCES = [
  "VEGAN",
  "VEGETARIAN",
  "PESCATARIAN",
  "KETOGENIC",
  "GLUTEN_FREE",
  "LACTOSE_FREE",
] as const;
export const DietaryPreferenceSchema = z.enum(DIETARY_PREFERENCES);
export type DietaryPreference = z.infer<typeof DietaryPreferenceSchema>;

export const DIETARY_PREFERENCE_LABELS_TR: Record<DietaryPreference, string> = {
  VEGAN: "Vegan",
  VEGETARIAN: "Vejetaryen",
  PESCATARIAN: "Pesketaryen",
  KETOGENIC: "Ketojenik",
  GLUTEN_FREE: "Glutensiz",
  LACTOSE_FREE: "Laktozsuz",
};

/** Hiç beslenme tarzı seçilmediğinde gösterilen etiket. */
export const DIETARY_STANDARD_LABEL_TR = "Standart";

/** Klinik olarak en sık görülen besin alerjen grupları. */
export const ALLERGENS = [
  "MILK_LACTOSE",
  "GLUTEN_WHEAT",
  "EGG",
  "NUTS_PEANUT",
  "FISH_SEAFOOD",
  "SOY",
  "SESAME",
] as const;
export const AllergenSchema = z.enum(ALLERGENS);
export type Allergen = z.infer<typeof AllergenSchema>;

export const ALLERGEN_LABELS_TR: Record<Allergen, string> = {
  MILK_LACTOSE: "Süt / Laktoz",
  GLUTEN_WHEAT: "Gluten / Buğday",
  EGG: "Yumurta",
  NUTS_PEANUT: "Kuruyemiş / Fıstık",
  FISH_SEAFOOD: "Balık / Deniz Ürünleri",
  SOY: "Soya",
  SESAME: "Susam",
};

export const MAX_DISLIKED_FOODS = 30;
export const MAX_DISLIKED_FOOD_LENGTH = 60;
export const MAX_DIETARY_NOTES_LENGTH = 500;
