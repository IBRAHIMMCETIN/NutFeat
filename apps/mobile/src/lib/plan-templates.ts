/**
 * Mobil plan editörü: hazır öğün şablonları ve başka bir plandan (bu danışanın mevcut planı veya
 * başka bir danışanın aktif planı) çoğaltma. Şablon uç noktası olmadığından şablonlar istemcide
 * sabittir; kalori dağılımı danışanın günlük hedefinden hesaplanır. Saf fonksiyonlar, Vitest'li.
 */
import { MEAL_TYPES, type DietPlan, type MealType } from "@nutfeat/shared";
import { parseDecimalTr } from "./clinic";
import { planItemToDraft, type PlanDraft } from "./clinic-review";

export interface PlanTemplate {
  id: string;
  title: string;
  description: string;
  /** Plana dahil öğünler: saat + günlük kalorinin payı (toplam 1). */
  meals: Partial<Record<MealType, { time: string; share: number }>>;
}

export const PLAN_TEMPLATES: readonly PlanTemplate[] = [
  {
    id: "standard-5",
    title: "Standart 5 öğün",
    description: "3 ana + 2 ara öğün (kahvaltı %25, öğle %30, akşam %25)",
    meals: {
      BREAKFAST: { time: "08:00", share: 0.25 },
      SNACK_1: { time: "10:30", share: 0.1 },
      LUNCH: { time: "13:00", share: 0.3 },
      SNACK_2: { time: "16:00", share: 0.1 },
      DINNER: { time: "19:00", share: 0.25 },
    },
  },
  {
    id: "classic-3",
    title: "3 ana öğün",
    description: "Ara öğünsüz klasik düzen (%30 · %35 · %35)",
    meals: {
      BREAKFAST: { time: "08:30", share: 0.3 },
      LUNCH: { time: "13:00", share: 0.35 },
      DINNER: { time: "19:00", share: 0.35 },
    },
  },
  {
    id: "six-meals",
    title: "6 öğün (gece ara öğünlü)",
    description: "Kas kazanımı / sık öğün düzeni, gece ara öğünü dahil",
    meals: {
      BREAKFAST: { time: "08:00", share: 0.22 },
      SNACK_1: { time: "10:30", share: 0.1 },
      LUNCH: { time: "13:00", share: 0.26 },
      SNACK_2: { time: "16:00", share: 0.1 },
      DINNER: { time: "19:00", share: 0.22 },
      SNACK_3: { time: "21:30", share: 0.1 },
    },
  },
  {
    id: "if-16-8",
    title: "Aralıklı oruç 16:8",
    description: "12:00–20:00 yeme penceresi: 2 ana + 1 ara öğün",
    meals: {
      LUNCH: { time: "12:00", share: 0.4 },
      SNACK_2: { time: "15:30", share: 0.15 },
      DINNER: { time: "19:30", share: 0.45 },
    },
  },
];

/** Öğün kalorilerini paylara göre dağıtır; yuvarlama farkı en büyük öğüne eklenir (toplam = günlük). */
export function splitKcal(dailyKcal: number, shares: readonly number[]): number[] {
  if (shares.length === 0) return [];
  const out = shares.map((s) => Math.round(dailyKcal * s));
  const diff = Math.round(dailyKcal) - out.reduce((a, b) => a + b, 0);
  const largest = out.indexOf(Math.max(...out));
  out[largest] = Math.max(0, out[largest]! + diff);
  return out;
}

/**
 * Şablonu taslağa uygular: öğün açık/kapalı durumu, saatleri ve hedef kalorileri şablondan gelir;
 * şablonda olan öğünlerin mevcut besinleri ve notları korunur, şablon dışı öğünler kapatılır.
 */
export function applyTemplate(draft: PlanDraft, template: PlanTemplate): PlanDraft {
  const daily = parseDecimalTr(draft.targets.kcal);
  const types = MEAL_TYPES.filter((t) => template.meals[t]);
  const kcals =
    daily && !Number.isNaN(daily)
      ? splitKcal(
          daily,
          types.map((t) => template.meals[t]!.share),
        )
      : [];
  return {
    ...draft,
    meals: draft.meals.map((m) => {
      const spec = template.meals[m.type];
      if (!spec) return { ...m, enabled: false };
      const i = types.indexOf(m.type);
      return {
        ...m,
        enabled: true,
        scheduledTime: spec.time,
        targetKcal: kcals.length ? String(kcals[i]) : m.targetKcal,
      };
    }),
  };
}

/**
 * Başka bir plandan çoğaltma: öğün yapısı, saatler, besinler (porsiyonlarıyla) ve notlar kopyalanır;
 * başlık, başlangıç tarihi ve günlük hedefler bu danışanın taslağından korunur. Öğün kalori
 * hedefleri kaynak plandaki paylarla bu danışanın günlük kalorisine ölçeklenir.
 */
export function copyPlanIntoDraft(draft: PlanDraft, source: DietPlan): PlanDraft {
  const byType = new Map(source.meals.map((m) => [m.type, m]));
  const sourceTotal = source.meals.reduce((s, m) => s + m.targetKcal, 0);
  const daily = parseDecimalTr(draft.targets.kcal);
  const enabledTypes = MEAL_TYPES.filter((t) => byType.has(t));
  const shares = enabledTypes.map((t) =>
    sourceTotal > 0 ? byType.get(t)!.targetKcal / sourceTotal : 1 / enabledTypes.length,
  );
  const kcals = daily && !Number.isNaN(daily) ? splitKcal(daily, shares) : null;
  return {
    ...draft,
    notes: draft.notes || source.notes || "",
    meals: draft.meals.map((m) => {
      const src = byType.get(m.type);
      if (!src) return { ...m, enabled: false, items: [], note: "" };
      const i = enabledTypes.indexOf(m.type);
      return {
        ...m,
        enabled: true,
        scheduledTime: src.scheduledTime,
        targetKcal: String(kcals ? kcals[i] : src.targetKcal),
        note: src.note ?? "",
        items: src.items.map(planItemToDraft),
      };
    }),
  };
}
