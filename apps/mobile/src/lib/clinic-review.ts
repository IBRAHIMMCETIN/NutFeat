/**
 * Klinik Modu (diyetisyen) inceleme & plan yönetimi saf yardımcıları: tahlil yorumunun
 * "Referans notu" + "Klinik değerlendirme" olarak birleştirilmesi/ayrılması, hedef formu
 * dönüşümü, diyet planı taslağı ↔ API girdisi ve öğün inceleme kuyruğu güncellemesi. Vitest ile test edilir.
 */
import {
  CreateDietPlanInputSchema,
  MEAL_TYPES,
  UpdateClientTargetsInputSchema,
  type CreateDietPlanInput,
  type DailyTargets,
  type DietPlan,
  type Food,
  type MacroTotals,
  type MealType,
  type UpdateClientTargetsInput,
  ZERO_MACROS,
  calculateItemMacros,
  portionGrams,
  sumMacroTotals,
} from "@nutfeat/shared";
import { parseDecimalTr } from "./clinic";

// --- Tahlil değerlendirmesi ---------------------------------------------------------------

const REF_PREFIX = "Referans notu: ";
const EVAL_PREFIX = "Klinik değerlendirme: ";

/** "Referans notu" ve "Klinik değerlendirme" alanlarını tek yorum metnine birleştirir (boşsa `undefined`). */
export function composeLabComment(reference: string, evaluation: string): string | undefined {
  const ref = reference.trim();
  const ev = evaluation.trim();
  if (!ref && !ev) return undefined;
  if (ref && !ev) return `${REF_PREFIX}${ref}`;
  if (!ref) return ev;
  return `${REF_PREFIX}${ref}\n\n${EVAL_PREFIX}${ev}`;
}

/** Kayıtlı yorumu düzenleme formu için iki alana ayırır (eski düz yorumlar değerlendirme sayılır). */
export function splitLabComment(comment: string | null | undefined): {
  reference: string;
  evaluation: string;
} {
  const text = (comment ?? "").trim();
  if (!text.startsWith(REF_PREFIX)) return { reference: "", evaluation: text };
  const rest = text.slice(REF_PREFIX.length);
  const i = rest.indexOf(`\n\n${EVAL_PREFIX}`);
  if (i < 0) return { reference: rest.trim(), evaluation: "" };
  return { reference: rest.slice(0, i).trim(), evaluation: rest.slice(i + 2 + EVAL_PREFIX.length).trim() };
}

// --- Günlük hedefler ----------------------------------------------------------------------

export interface TargetsForm {
  kcal: string;
  protein: string;
  carbs: string;
  fat: string;
  waterMl: string;
  steps: string;
}

export const TARGET_FIELDS: { key: keyof TargetsForm; label: string; unit: string }[] = [
  { key: "kcal", label: "Kalori", unit: "kcal" },
  { key: "protein", label: "Protein", unit: "g" },
  { key: "carbs", label: "Karbonhidrat", unit: "g" },
  { key: "fat", label: "Yağ", unit: "g" },
  { key: "waterMl", label: "Su", unit: "ml" },
  { key: "steps", label: "Adım", unit: "adım" },
];

const fmt = (n: number | undefined) => (n == null ? "" : String(n).replace(".", ","));

export function targetsToForm(t: Partial<DailyTargets> | null | undefined): TargetsForm {
  return {
    kcal: fmt(t?.kcal),
    protein: fmt(t?.protein),
    carbs: fmt(t?.carbs),
    fat: fmt(t?.fat),
    waterMl: fmt(t?.waterMl),
    steps: fmt(t?.steps),
  };
}

/**
 * Formdaki yalnızca değişen alanları PATCH girdisine çevirir (kalori/su/adım tam sayı).
 * Geçersiz değerde `{ error }`, değişiklik yoksa `{ error: "Değişiklik yok" }` döner.
 */
export function targetsFormToInput(
  form: TargetsForm,
  current: Partial<DailyTargets> | null | undefined,
): { input: UpdateClientTargetsInput } | { error: string } {
  const out: Record<string, number> = {};
  for (const f of TARGET_FIELDS) {
    const v = parseDecimalTr(form[f.key]);
    if (v === undefined) continue;
    if (Number.isNaN(v) || v < 0) return { error: `${f.label} için geçerli bir sayı girin` };
    const value = f.key === "kcal" || f.key === "waterMl" || f.key === "steps" ? Math.round(v) : v;
    if (current?.[f.key] !== value) out[f.key] = value;
  }
  if (Object.keys(out).length === 0) return { error: "Değişiklik yok" };
  const parsed = UpdateClientTargetsInputSchema.safeParse(out);
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(" · ") };
  return { input: parsed.data };
}

// --- Diyet planı taslağı ------------------------------------------------------------------

/** Canlı makro hesabı için taslağa bağlanan katalog besini (100 g değerleri + porsiyonlar). */
export type PlanDraftFood = Pick<
  Food,
  | "foodId"
  | "name"
  | "displayLabel"
  | "per100g"
  | "weightState"
  | "requiresCooking"
  | "portions"
  | "unit"
  | "measure"
>;

export interface PlanItemDraft {
  key: string;
  foodId?: string;
  name: string;
  /** Gram/ml girişi (porsiyon seçiliyse yok sayılır). */
  grams: string;
  measure?: "g" | "ml";
  /** Adet + boyut seçimi (yumurta L, dilim ekmek…); sunucu gramı katalog porsiyonundan hesaplar. */
  portion?: { key: string; count: number } | null;
  /** Katalog besini yüklendiyse canlı kalori/makro hesaplanır; serbest metin kalemde yoktur. */
  food?: PlanDraftFood;
  /** Kalem notu (ör. "haşlanmış", "1 kase"). */
  note?: string;
}

export interface PlanMealDraft {
  type: MealType;
  enabled: boolean;
  scheduledTime: string;
  targetKcal: string;
  note: string;
  items: PlanItemDraft[];
}

export interface PlanDraft {
  title: string;
  startDate: string;
  notes: string;
  targets: { kcal: string; protein: string; carbs: string; fat: string };
  meals: PlanMealDraft[];
}

export const DEFAULT_MEAL_TIMES: Record<MealType, string> = {
  BREAKFAST: "08:00",
  SNACK_1: "10:30",
  LUNCH: "13:00",
  SNACK_2: "16:00",
  DINNER: "19:00",
  SNACK_3: "21:30",
};

/** Varsayılan kalori dağılımı (gece ara öğünü kapalı başlar). */
const DEFAULT_SPLIT: Record<MealType, number> = {
  BREAKFAST: 0.25,
  SNACK_1: 0.1,
  LUNCH: 0.3,
  SNACK_2: 0.1,
  DINNER: 0.25,
  SNACK_3: 0,
};

let itemSeq = 0;
export const newItemKey = () => `item-${Date.now()}-${++itemSeq}`;

/** Plan kalemi → taslak kalemi (porsiyon seçimi ve kalem notu korunur). */
export function planItemToDraft(it: DietPlan["meals"][number]["items"][number]): PlanItemDraft {
  return {
    key: newItemKey(),
    ...(it.foodId ? { foodId: it.foodId } : {}),
    name: it.name,
    grams: fmt(it.grams),
    ...(it.measure ? { measure: it.measure } : {}),
    ...(it.portion ? { portion: { key: it.portion.key, count: it.portion.count } } : {}),
    ...(it.note ? { note: it.note } : {}),
  };
}

/** Aktif plan varsa onu, yoksa danışan hedeflerine göre varsayılan 5 öğünlü taslağı üretir. */
export function planDraftFrom(
  plan: DietPlan | null | undefined,
  targets: Partial<DailyTargets> | null | undefined,
  today: string,
  clientName: string,
): PlanDraft {
  const t = plan?.dailyTargets ?? targets;
  const kcal = t?.kcal ?? 0;
  const byType = new Map((plan?.meals ?? []).map((m) => [m.type, m]));
  return {
    title: plan?.title ?? `${clientName.split(" ")[0] ?? clientName} · Beslenme Planı`,
    startDate: today,
    notes: plan?.notes ?? "",
    targets: {
      kcal: fmt(t?.kcal),
      protein: fmt(t?.protein),
      carbs: fmt(t?.carbs),
      fat: fmt(t?.fat),
    },
    meals: MEAL_TYPES.map((type) => {
      const m = byType.get(type);
      if (m) {
        return {
          type,
          enabled: true,
          scheduledTime: m.scheduledTime,
          targetKcal: String(m.targetKcal),
          note: m.note ?? "",
          items: m.items.map(planItemToDraft),
        };
      }
      return {
        type,
        enabled: !plan && DEFAULT_SPLIT[type] > 0,
        scheduledTime: DEFAULT_MEAL_TIMES[type],
        targetKcal: kcal ? String(Math.round(kcal * DEFAULT_SPLIT[type])) : "",
        note: "",
        items: [],
      };
    }),
  };
}

/** Taslağı `POST /diet-plans` girdisine çevirip paylaşılan Zod şemasıyla doğrular. */
export function planDraftToInput(
  draft: PlanDraft,
  base: Partial<DailyTargets> | null | undefined,
): { input: CreateDietPlanInput } | { error: string } {
  const num = (s: string, label: string, int = false) => {
    const v = parseDecimalTr(s);
    if (v === undefined || Number.isNaN(v) || v < 0) throw new Error(`${label} için geçerli bir sayı girin`);
    return int ? Math.round(v) : v;
  };
  try {
    const dailyTargets = {
      ...(base ?? {}),
      kcal: num(draft.targets.kcal, "Günlük kalori", true),
      protein: num(draft.targets.protein, "Protein"),
      carbs: num(draft.targets.carbs, "Karbonhidrat"),
      fat: num(draft.targets.fat, "Yağ"),
      waterMl: base?.waterMl ?? 2000,
    };
    const meals = draft.meals
      .filter((m) => m.enabled)
      .map((m) => ({
        type: m.type,
        scheduledTime: m.scheduledTime.trim().replace(".", ":").padStart(5, "0"),
        targetKcal: num(m.targetKcal || "0", "Öğün kalorisi", true),
        items: m.items
          .filter((i) => i.name.trim())
          .map((i) => {
            // Porsiyonlu kalemde gram, porsiyondan türetilir (sunucu da aynı kuralla yeniden hesaplar).
            const grams =
              i.foodId && i.portion && i.food ? planItemGrams(i) : num(i.grams, `${i.name} miktarı`);
            if (!(grams > 0)) throw new Error(`${i.name} için miktar girin`);
            return {
              ...(i.foodId ? { foodId: i.foodId } : {}),
              name: i.name.trim(),
              grams,
              ...(i.foodId && i.portion ? { portion: { key: i.portion.key, count: i.portion.count } } : {}),
              ...(i.note?.trim() ? { note: i.note.trim() } : {}),
            };
          }),
        ...(m.note.trim() ? { note: m.note.trim() } : {}),
      }));
    if (meals.length === 0) return { error: "En az bir öğün seçin" };
    const parsed = CreateDietPlanInputSchema.safeParse({
      title: draft.title,
      startDate: draft.startDate,
      dailyTargets,
      meals,
      ...(draft.notes.trim() ? { notes: draft.notes.trim() } : {}),
    });
    if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(" · ") };
    return { input: parsed.data };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

/** Kalemin etkin gramı: porsiyon seçildiyse adet × porsiyon gramı, değilse girilen gram. */
export function planItemGrams(item: Pick<PlanItemDraft, "grams" | "portion" | "food">): number {
  if (item.portion && item.food) {
    const option = item.food.portions?.find((p) => p.key === item.portion!.key);
    if (option) return portionGrams(option, item.portion.count);
  }
  const g = parseDecimalTr(item.grams);
  return g === undefined || Number.isNaN(g) ? 0 : g;
}

/** Kalemin anlık kalori/makrosu (yalnızca katalog besini yüklü kalemler; serbest metin → `null`). */
export function planItemMacros(item: PlanItemDraft): MacroTotals | null {
  if (!item.food) return null;
  const g = planItemGrams(item);
  return g > 0 ? calculateItemMacros(item.food.per100g, g) : ZERO_MACROS;
}

/** Öğün toplam kalori & makrosu — API ile aynı deterministik motor (packages/shared). */
export function planMealMacros(meal: Pick<PlanMealDraft, "items">): MacroTotals {
  return sumMacroTotals(meal.items.map(planItemMacros).filter((m): m is MacroTotals => m !== null));
}

/** Günlük toplam: yalnızca plana dahil (açık) öğünler. */
export function planDayMacros(draft: Pick<PlanDraft, "meals">): MacroTotals {
  return sumMacroTotals(draft.meals.filter((m) => m.enabled).map(planMealMacros));
}

/** Taslağa katalog besinlerini bağlar (aktif plandan yüklenen kalemler için `foodsByIds` sonucu). */
export function hydratePlanDraft(draft: PlanDraft, foods: readonly PlanDraftFood[]): PlanDraft {
  const byId = new Map(foods.map((f) => [f.foodId, f]));
  return {
    ...draft,
    meals: draft.meals.map((m) => ({
      ...m,
      items: m.items.map((i) => {
        const food = i.foodId && !i.food ? byId.get(i.foodId) : undefined;
        return food ? { ...i, food } : i;
      }),
    })),
  };
}

/** Taslaktaki, henüz besin bilgisi yüklenmemiş katalog kalemlerinin kimlikleri. */
export const unhydratedFoodIds = (draft: PlanDraft): string[] => [
  ...new Set(draft.meals.flatMap((m) => m.items.filter((i) => i.foodId && !i.food).map((i) => i.foodId!))),
];

/** Planlanan öğünlerin toplam hedef kalorisi (günlük hedefle karşılaştırma için). */
export const plannedKcalTotal = (draft: PlanDraft) =>
  draft.meals.filter((m) => m.enabled).reduce((s, m) => s + (Number(parseDecimalTr(m.targetKcal)) || 0), 0);

// --- Öğün inceleme kuyruğu ----------------------------------------------------------------

export interface ReviewQueueData<T extends { mealId: string }> {
  pages: { items: T[]; nextCursor: string | null }[];
  pageParams: unknown[];
}

/** İncelenen öğünü bekleyen kuyruğundan anında düşürür (Optimistic UI). */
export function removeFromQueue<T extends { mealId: string }>(
  data: ReviewQueueData<T> | undefined,
  mealId: string,
): ReviewQueueData<T> | undefined {
  if (!data) return data;
  return {
    ...data,
    pages: data.pages.map((p) => ({ ...p, items: p.items.filter((i) => i.mealId !== mealId) })),
  };
}

export type ReviewAction = "approve" | "comment" | "flag";

/** Öğün inceleme gövdesi: "Hızlı Onayla" yorumsuz, "Yorumla ve Onayla" / "Plana Uygun Değil" yorumlu. */
export function reviewBody(
  action: ReviewAction,
  meal: { clientId: string; date: string },
  comment: string,
): { clientId: string; date: string; outcome: "APPROVED" | "NEEDS_REVISION"; comment?: string } {
  const c = comment.trim();
  return {
    clientId: meal.clientId,
    date: meal.date,
    outcome: action === "flag" ? "NEEDS_REVISION" : "APPROVED",
    ...(action !== "approve" && c ? { comment: c } : {}),
  };
}
