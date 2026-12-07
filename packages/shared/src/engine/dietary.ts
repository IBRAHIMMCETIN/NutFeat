import {
  ALLERGEN_LABELS_TR,
  DIETARY_PREFERENCE_LABELS_TR,
  type Allergen,
  type DietaryPreference,
} from "../domain/dietary.js";
import type { FoodCategory } from "../schemas/nutrition.js";
import { normalizeFoodName } from "../schemas/nutrition.js";

/**
 * Diyet planı yazılırken seçilen besinin danışanın alerjen, beslenme tarzı ve tüketmek istemediği
 * besinlerle olası eşleşmesini bulan saf, deterministik motor. Sonuç bilgilendiricidir (engellemez);
 * anahtar kelime tabanlıdır, bu yüzden yanlış pozitif/negatif olabilir.
 */

export type DietaryConflictKind = "ALLERGEN" | "PREFERENCE" | "DISLIKED";

export interface DietaryConflict {
  kind: DietaryConflictKind;
  /** Alerjen/tercih kodu ya da danışanın yazdığı besin adı. */
  code: string;
  /** Türkçe gösterim etiketi. */
  label: string;
  /** Diyetisyene gösterilecek kısa açıklama. */
  message: string;
}

export interface DietaryProfileLike {
  dietaryPreferences?: readonly DietaryPreference[] | null;
  allergens?: readonly Allergen[] | null;
  dislikedFoods?: readonly string[] | null;
}

export interface FoodLike {
  name: string;
  displayLabel?: string;
  category?: FoodCategory;
  per100g?: { carbs: number };
}

/** Anahtar kelimeler `normalizeFoodName` biçimindedir (küçük harf, Türkçe karakterler sadeleştirilmiş). */
const DAIRY_KEYWORDS = [
  "sut",
  "sutlu",
  "peynir",
  "kasar",
  "lor",
  "labne",
  "yogurt",
  "ayran",
  "kefir",
  "tereyag",
  "krema",
  "kaymak",
  "dondurma",
  "sutlac",
  "muhallebi",
  "whey",
  "laktoz",
  "mozzarella",
  "parmesan",
  "cheddar",
  "hellim",
  "tulum",
];

const GLUTEN_KEYWORDS = [
  "bugday",
  "un",
  "ekmek",
  "makarna",
  "bulgur",
  "arpa",
  "cavdar",
  "irmik",
  "simit",
  "borek",
  "kuskus",
  "eriste",
  "sehriye",
  "galeta",
  "biskuvi",
  "kraker",
  "lavas",
  "pide",
  "pizza",
  "tost",
  "gluten",
  "yufka",
  "gofret",
  "kek",
  "kurabiye",
  "pogaca",
  "acma",
  "baklava",
  "manti",
  "lahmacun",
  "seitan",
  "firik",
  "tarhana",
  "kepek",
];

const EGG_KEYWORDS = ["yumurta", "omlet", "menemen", "mayonez"];

const NUT_KEYWORDS = [
  "findik",
  "fistik",
  "ceviz",
  "badem",
  "kaju",
  "antep",
  "pikan",
  "makadamya",
  "kuruyemis",
  "nutella",
];

const FISH_KEYWORDS = [
  "balik",
  "somon",
  "ton",
  "levrek",
  "cipura",
  "hamsi",
  "sardalya",
  "uskumru",
  "palamut",
  "lufer",
  "alabalik",
  "mezgit",
  "karides",
  "midye",
  "kalamar",
  "ahtapot",
  "istakoz",
  "yengec",
  "deniz",
  "havyar",
  "surimi",
];

const SOY_KEYWORDS = ["soya", "tofu", "edamame", "tempeh", "miso"];

const SESAME_KEYWORDS = ["susam", "tahin", "simit", "humus", "helva"];

const MEAT_KEYWORDS = [
  "et",
  "dana",
  "kuzu",
  "koyun",
  "keci",
  "biftek",
  "kiyma",
  "kofte",
  "sucuk",
  "salam",
  "sosis",
  "pastirma",
  "jambon",
  "kavurma",
  "doner",
  "kebap",
  "kebabi",
  "ciger",
  "tavuk",
  "hindi",
  "pilic",
  "but",
  "gogus",
  "kanat",
  "bonfile",
  "antrikot",
  "iskembe",
  "pirzola",
  "burger",
  "hamburger",
];

const HONEY_KEYWORDS = ["bal", "jelatin"];

const MEAT_CATEGORIES: readonly FoodCategory[] = ["RED_MEAT", "POULTRY", "PROCESSED_MEAT"];
const FISH_CATEGORIES: readonly FoodCategory[] = ["FISH_SEAFOOD"];
const DAIRY_CATEGORIES: readonly FoodCategory[] = ["DAIRY", "CHEESE"];
const EGG_CATEGORIES: readonly FoodCategory[] = ["EGG"];

/** Ketojenik beslenmede uyarı verilecek 100 g karbonhidrat eşiği. */
export const KETO_CARB_WARNING_PER_100G = 15;

interface AllergenRule {
  keywords: readonly string[];
  categories?: readonly FoodCategory[];
  /** Bu ifadeler besin adında geçiyorsa eşleşme yok sayılır (ör. "laktozsuz süt"). */
  exempt?: readonly string[];
}

const ALLERGEN_RULES: Record<Allergen, AllergenRule> = {
  MILK_LACTOSE: {
    keywords: DAIRY_KEYWORDS,
    categories: DAIRY_CATEGORIES,
    exempt: ["badem sutu", "soya sutu", "yulaf sutu", "hindistan cevizi sutu", "pirinc sutu"],
  },
  GLUTEN_WHEAT: { keywords: GLUTEN_KEYWORDS, exempt: ["glutensiz"] },
  EGG: { keywords: EGG_KEYWORDS, categories: EGG_CATEGORIES },
  NUTS_PEANUT: { keywords: NUT_KEYWORDS, exempt: ["hindistan cevizi"] },
  FISH_SEAFOOD: {
    keywords: FISH_KEYWORDS,
    categories: FISH_CATEGORIES,
    exempt: ["deniz tuzu", "deniz borulcesi"],
  },
  SOY: { keywords: SOY_KEYWORDS },
  SESAME: { keywords: SESAME_KEYWORDS },
};

function tokensOf(text: string): string[] {
  return normalizeFoodName(text)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 0);
}

/**
 * Kelime eşleşmesi: tek harfli kısa anahtarlar (ör. "un", "et", "ton", "bal") yalnızca tam kelime olarak,
 * uzun anahtarlar Türkçe eklerle (ör. "peynirli", "fındıklı") kelime başında eşleşir.
 */
function matchesKeyword(tokens: readonly string[], keyword: string): boolean {
  if (keyword.length <= 3) return tokens.includes(keyword);
  return tokens.some((t) => t.startsWith(keyword));
}

function textOf(food: FoodLike): string {
  return normalizeFoodName(`${food.name} ${food.displayLabel ?? ""}`);
}

function matchesRule(food: FoodLike, rule: AllergenRule): boolean {
  const text = textOf(food);
  if (rule.exempt?.some((e) => text.includes(e))) return false;
  if (food.category && rule.categories?.includes(food.category)) return true;
  const tokens = tokensOf(text);
  return rule.keywords.some((k) => matchesKeyword(tokens, k));
}

const isMeat = (food: FoodLike): boolean =>
  matchesRule(food, {
    keywords: MEAT_KEYWORDS,
    categories: MEAT_CATEGORIES,
    exempt: ["soya kiyma", "vegan", "bitkisel", "kuzukulagi", "keciboynuzu"],
  });
const isFish = (food: FoodLike): boolean => matchesRule(food, ALLERGEN_RULES.FISH_SEAFOOD);
const isDairy = (food: FoodLike): boolean => matchesRule(food, ALLERGEN_RULES.MILK_LACTOSE);
const isEgg = (food: FoodLike): boolean => matchesRule(food, ALLERGEN_RULES.EGG);
const isGluten = (food: FoodLike): boolean => matchesRule(food, ALLERGEN_RULES.GLUTEN_WHEAT);
const hasLactose = (food: FoodLike): boolean => !textOf(food).includes("laktozsuz") && isDairy(food);

/** Tercih ihlali: besin bu beslenme tarzına uymuyorsa açıklama döner. */
function preferenceViolation(food: FoodLike, pref: DietaryPreference): string | null {
  switch (pref) {
    case "VEGAN":
      if (isMeat(food) || isFish(food)) return "Hayvansal ürün (et/balık) içeriyor olabilir";
      if (isDairy(food) || isEgg(food)) return "Süt ürünü veya yumurta içeriyor olabilir";
      if (tokensOf(textOf(food)).some((t) => HONEY_KEYWORDS.includes(t)))
        return "Hayvansal kaynaklı olabilir";
      return null;
    case "VEGETARIAN":
      return isMeat(food) || isFish(food) ? "Et veya balık içeriyor olabilir" : null;
    case "PESCATARIAN":
      return isMeat(food) ? "Et/tavuk içeriyor olabilir" : null;
    case "GLUTEN_FREE":
      return isGluten(food) ? "Gluten içeriyor olabilir" : null;
    case "LACTOSE_FREE":
      return hasLactose(food) ? "Laktoz içeriyor olabilir" : null;
    case "KETOGENIC":
      return food.per100g && food.per100g.carbs >= KETO_CARB_WARNING_PER_100G
        ? `Karbonhidratı yüksek (100 g'da ${Math.round(food.per100g.carbs)} g)`
        : null;
  }
}

/** Anlamsız/genel kelimeler sevilmeyen besin eşleşmesinde yok sayılır. */
const DISLIKE_STOPWORDS = new Set([
  "urun",
  "urunler",
  "urunleri",
  "yemek",
  "yemekler",
  "yemekleri",
  "ve",
  "ile",
  "turu",
  "cesit",
  "cesitleri",
  "her",
  "tur",
  "gibi",
  "olan",
]);

/**
 * Sevilmeyen besin eşleşmesi: iki kelimeden kısa olanı en az 4 harfse ve diğerinin başlangıcıysa eşleşir
 * (ör. "Kinoalı ürünler" ↔ "Kinoa", "Ciğer" ↔ "Dana ciğeri", "Tarçın" ↔ "Tarçınlı süt").
 */
function matchesDisliked(food: FoodLike, disliked: string): boolean {
  const foodTokens = tokensOf(textOf(food));
  const terms = tokensOf(disliked).filter((t) => !DISLIKE_STOPWORDS.has(t));
  if (terms.length === 0) return false;
  return terms.some((term) =>
    foodTokens.some((ft) => {
      const [short, long] = ft.length <= term.length ? [ft, term] : [term, ft];
      return short.length >= 4 ? long.startsWith(short) : short === long && short.length >= 2;
    }),
  );
}

/** Besinin danışan profiliyle olası çakışmaları: önce alerjenler, sonra tarz, sonra sevilmeyenler. */
export function findDietaryConflicts(
  food: FoodLike,
  profile: DietaryProfileLike | null | undefined,
): DietaryConflict[] {
  if (!profile) return [];
  const conflicts: DietaryConflict[] = [];
  for (const allergen of profile.allergens ?? []) {
    if (matchesRule(food, ALLERGEN_RULES[allergen])) {
      conflicts.push({
        kind: "ALLERGEN",
        code: allergen,
        label: ALLERGEN_LABELS_TR[allergen],
        message: `Alerjen: ${ALLERGEN_LABELS_TR[allergen]}`,
      });
    }
  }
  for (const pref of profile.dietaryPreferences ?? []) {
    const reason = preferenceViolation(food, pref);
    if (reason) {
      conflicts.push({
        kind: "PREFERENCE",
        code: pref,
        label: DIETARY_PREFERENCE_LABELS_TR[pref],
        message: `${DIETARY_PREFERENCE_LABELS_TR[pref]} beslenmeye uygun olmayabilir: ${reason}`,
      });
    }
  }
  for (const disliked of profile.dislikedFoods ?? []) {
    if (matchesDisliked(food, disliked)) {
      conflicts.push({
        kind: "DISLIKED",
        code: disliked,
        label: disliked,
        message: `Danışan tüketmek istemiyor: ${disliked}`,
      });
    }
  }
  return conflicts;
}

/** Danışan herhangi bir beslenme tercihi/alerjen/sevilmeyen besin/not belirtmiş mi? */
export function hasDietaryInfo(
  profile: (DietaryProfileLike & { dietaryNotes?: string | null }) | null | undefined,
): boolean {
  if (!profile) return false;
  return (
    (profile.dietaryPreferences?.length ?? 0) > 0 ||
    (profile.allergens?.length ?? 0) > 0 ||
    (profile.dislikedFoods?.length ?? 0) > 0 ||
    !!profile.dietaryNotes?.trim()
  );
}

/** Katalog adından sevilmeyen besin etiketi: parantez içi ayrıntı atılır ("Tarçın (Toz)" → "Tarçın"). */
export function dislikedTagOf(foodName: string): string {
  const base = foodName
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return base || foodName.trim();
}

/**
 * Sevilmeyen besin otomatik tamamlama önerileri: katalog sonuçlarından etiket üretir, Türkçe karakter
 * duyarsız tekrarları ve listede zaten olanları ayıklar.
 */
export function dislikedFoodSuggestions(
  foods: readonly { name: string }[],
  existing: readonly string[],
  limit = 8,
): string[] {
  const seen = new Set(existing.map((e) => normalizeFoodName(e)));
  const out: string[] = [];
  for (const f of foods) {
    const tag = dislikedTagOf(f.name);
    const key = normalizeFoodName(tag);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= limit) break;
  }
  return out;
}
