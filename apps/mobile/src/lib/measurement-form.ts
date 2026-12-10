/**
 * Ölçüm & Tanita formu (danışan "Ölçümlerim" ve Klinik Modu ortak): form metinleri ↔ API gövdesi,
 * BKİ serisi, başlangıca / son ölçüme göre değişim özeti. Saf fonksiyonlar, Vitest ile test edilir.
 */
import {
  CreateSelfMeasurementInputSchema,
  CreateTanitaInputSchema,
  MEASUREMENT_METRIC_META,
  SEGMENTS,
  UpdateMeasurementInputSchema,
  bmiOf,
  compareMeasurementsChronologically,
  type BodyMeasurement,
  type CreateSelfMeasurementInput,
  type CreateTanitaInput,
  type MeasurementMetric,
  type Segment,
  type SegmentalAnalysis,
  type UpdateMeasurementInput,
} from "@nutfeat/shared";
import { parseDecimalTr } from "./clinic";
import { isoToTr, trToIso } from "./date-input";

/** Formda gösterilen alanlar: Tanita (tam vücut analizi) ve kilo/çevre ölçümü. */
export const TANITA_FIELDS: readonly MeasurementMetric[] = [
  "weightKg",
  "bodyFatPct",
  "bodyFatKg",
  "muscleMassKg",
  "bodyWaterPct",
  "visceralFatRating",
  "bmrKcal",
  "metabolicAge",
  "boneMassKg",
  "waistCm",
  "hipCm",
  "chestCm",
  "armCm",
  "thighCm",
  "neckCm",
];
export const BASIC_FIELDS: readonly MeasurementMetric[] = [
  "weightKg",
  "waistCm",
  "hipCm",
  "chestCm",
  "armCm",
  "thighCm",
  "neckCm",
  "bodyFatPct",
  "muscleMassKg",
  "bodyWaterPct",
];
export const TANITA_REQUIRED: readonly MeasurementMetric[] = ["weightKg", "bodyFatPct", "muscleMassKg"];

export type MeasurementKind = "TANITA" | "BASIC";

export interface MeasurementFormState {
  date: string;
  values: Partial<Record<MeasurementMetric, string>>;
  segmental: Partial<Record<Segment, { fatPct: string; muscleKg: string }>>;
  note: string;
}

const dec = (n: number | undefined) => (n == null ? "" : String(n).replace(".", ","));

export function emptyMeasurementForm(todayIso: string): MeasurementFormState {
  return { date: isoToTr(todayIso), values: {}, segmental: {}, note: "" };
}

/** Düzenleme: mevcut ölçüm → form. */
export function measurementToForm(
  m: BodyMeasurement,
  audience: "client" | "dietitian",
): MeasurementFormState {
  const values: Partial<Record<MeasurementMetric, string>> = {};
  for (const k of TANITA_FIELDS) values[k] = dec(m[k as keyof BodyMeasurement] as number | undefined);
  const segmental: MeasurementFormState["segmental"] = {};
  for (const s of SEGMENTS) {
    const v = m.segmental?.[s];
    segmental[s] = { fatPct: dec(v?.fatPct), muscleKg: dec(v?.muscleKg) };
  }
  return {
    date: isoToTr(m.measuredAt),
    values,
    segmental,
    note: (audience === "dietitian" ? m.dietitianNote : m.clientNote) ?? "",
  };
}

type Parsed =
  { nums: Partial<Record<MeasurementMetric, number>>; segmental: SegmentalAnalysis } | { error: string };

function parseValues(state: MeasurementFormState, fields: readonly MeasurementMetric[]): Parsed {
  const nums: Partial<Record<MeasurementMetric, number>> = {};
  for (const k of fields) {
    const raw = state.values[k] ?? "";
    const n = parseDecimalTr(raw);
    if (n === undefined) continue;
    const meta = MEASUREMENT_METRIC_META[k];
    if (Number.isNaN(n) || n < 0) return { error: `${meta.formLabel} geçerli bir sayı olmalı.` };
    nums[k] = meta.integer ? Math.round(n) : n;
  }
  const segmental: SegmentalAnalysis = {};
  for (const s of SEGMENTS) {
    const v = state.segmental[s];
    if (!v) continue;
    const fat = parseDecimalTr(v.fatPct);
    const muscle = parseDecimalTr(v.muscleKg);
    if ((fat !== undefined && Number.isNaN(fat)) || (muscle !== undefined && Number.isNaN(muscle))) {
      return { error: "Segmental analiz değerlerini kontrol edin." };
    }
    if (fat !== undefined || muscle !== undefined) {
      segmental[s] = {
        ...(fat !== undefined ? { fatPct: fat } : {}),
        ...(muscle !== undefined ? { muscleKg: muscle } : {}),
      };
    }
  }
  return { nums, segmental };
}

const firstIssue = (e: { issues: { path: PropertyKey[]; message: string }[] }) => {
  const issue = e.issues[0];
  const key = issue?.path[0];
  const label =
    typeof key === "string" && key in MEASUREMENT_METRIC_META
      ? MEASUREMENT_METRIC_META[key as MeasurementMetric].formLabel
      : null;
  return label ? `${label}: değer aralık dışı.` : "Değerleri kontrol edin (aralık dışı).";
};

/** Yeni Tanita kaydı gövdesi (kilo, yağ oranı, kas kütlesi zorunlu). */
export function tanitaFormToInput(
  state: MeasurementFormState,
): { input: CreateTanitaInput } | { error: string } {
  const measuredAt = trToIso(state.date);
  if (!measuredAt) return { error: "Ölçüm tarihini GG.AA.YYYY biçiminde girin." };
  const p = parseValues(state, TANITA_FIELDS);
  if ("error" in p) return p;
  if (TANITA_REQUIRED.some((k) => p.nums[k] === undefined)) {
    return { error: "Kilo, yağ oranı ve kas kütlesi zorunludur." };
  }
  const parsed = CreateTanitaInputSchema.safeParse({
    measuredAt,
    ...p.nums,
    ...(Object.keys(p.segmental).length ? { segmental: p.segmental } : {}),
    ...(state.note.trim() ? { dietitianNote: state.note.trim() } : {}),
  });
  return parsed.success ? { input: parsed.data } : { error: firstIssue(parsed.error) };
}

/** Yeni kilo/çevre ölçümü gövdesi (yalnızca kilo zorunlu); not alanı role göre seçilir. */
export function basicFormToInput(
  state: MeasurementFormState,
  audience: "client" | "dietitian",
): { input: CreateSelfMeasurementInput } | { error: string } {
  const measuredAt = trToIso(state.date);
  if (!measuredAt) return { error: "Ölçüm tarihini GG.AA.YYYY biçiminde girin." };
  const p = parseValues(state, BASIC_FIELDS);
  if ("error" in p) return p;
  if (p.nums.weightKg === undefined) return { error: "Kilo zorunludur." };
  const note = state.note.trim();
  const parsed = CreateSelfMeasurementInputSchema.safeParse({
    measuredAt,
    ...p.nums,
    ...(note ? (audience === "dietitian" ? { dietitianNote: note } : { clientNote: note }) : {}),
  });
  return parsed.success ? { input: parsed.data } : { error: firstIssue(parsed.error) };
}

/**
 * Düzenleme gövdesi: yalnızca değişen alanlar; boşaltılan isteğe bağlı alan `null` (kaldırılır).
 * Tanita kaydında zorunlu alanlar boşaltılamaz.
 */
export function measurementPatch(
  original: BodyMeasurement,
  state: MeasurementFormState,
  audience: "client" | "dietitian",
): { input: UpdateMeasurementInput } | { error: string } {
  const before = measurementToForm(original, audience);
  const measuredAt = trToIso(state.date);
  if (!measuredAt) return { error: "Ölçüm tarihini GG.AA.YYYY biçiminde girin." };
  const fields = original.source === "TANITA" ? TANITA_FIELDS : BASIC_FIELDS;
  const p = parseValues(state, fields);
  if ("error" in p) return p;
  const out: Record<string, unknown> = {};
  if (measuredAt !== original.measuredAt) out.measuredAt = measuredAt;
  for (const k of fields) {
    if ((state.values[k] ?? "") === (before.values[k] ?? "")) continue;
    const v = p.nums[k];
    if (v === undefined) {
      if (k === "weightKg" || (original.source === "TANITA" && TANITA_REQUIRED.includes(k))) {
        return { error: `${MEASUREMENT_METRIC_META[k].formLabel} boş bırakılamaz.` };
      }
      out[k] = null;
    } else out[k] = v;
  }
  if (original.source === "TANITA") {
    const segChanged = SEGMENTS.some(
      (s) =>
        (state.segmental[s]?.fatPct ?? "") !== (before.segmental[s]?.fatPct ?? "") ||
        (state.segmental[s]?.muscleKg ?? "") !== (before.segmental[s]?.muscleKg ?? ""),
    );
    if (segChanged) out.segmental = Object.keys(p.segmental).length ? p.segmental : null;
  }
  if (state.note !== before.note) {
    out[audience === "dietitian" ? "dietitianNote" : "clientNote"] = state.note.trim() || null;
  }
  if (Object.keys(out).length === 0) return { error: "Kaydedilecek bir değişiklik yok." };
  const parsed = UpdateMeasurementInputSchema.safeParse(out);
  return parsed.success ? { input: parsed.data } : { error: firstIssue(parsed.error) };
}

export interface ProgressSummary {
  latestWeightKg: number | null;
  bmi: number | null;
  /** Başlangıç kilosu: profildeki `startWeightKg`, yoksa ilk ölçüm. */
  startWeightKg: number | null;
  sinceStartKg: number | null;
  /** Son ölçüme göre (bir önceki kilo kaydına göre) fark. */
  sinceLastKg: number | null;
  toTargetKg: number | null;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Değişim özet kartları: güncel kilo, BKİ, başlangıca / son ölçüme göre fark, hedefe kalan. */
export function progressSummary(
  items: readonly BodyMeasurement[],
  profile: { heightCm?: number; startWeightKg?: number; targetWeightKg?: number } | null | undefined,
): ProgressSummary {
  const weights = [...items].sort(compareMeasurementsChronologically).map((m) => m.weightKg);
  const latest = weights.at(-1) ?? null;
  const prev = weights.length >= 2 ? weights[weights.length - 2]! : null;
  const start = profile?.startWeightKg ?? weights[0] ?? null;
  return {
    latestWeightKg: latest,
    bmi: bmiOf(latest, profile?.heightCm),
    startWeightKg: start,
    sinceStartKg: latest !== null && start !== null ? r1(latest - start) : null,
    sinceLastKg: latest !== null && prev !== null ? r1(latest - prev) : null,
    toTargetKg: latest !== null && profile?.targetWeightKg ? r1(latest - profile.targetWeightKg) : null,
  };
}

/** Grafik serisi: seçilen alan; `bmi` seçiliyse her kilo kaydından boy ile hesaplanır. */
export function metricSeries(
  items: readonly BodyMeasurement[],
  metric: MeasurementMetric | "bmi",
  heightCm: number | undefined,
): { measuredAt: string; value: number }[] {
  const sorted = [...items].sort(compareMeasurementsChronologically);
  if (metric === "bmi") {
    return sorted
      .map((m) => ({ measuredAt: m.measuredAt, value: bmiOf(m.weightKg, heightCm) }))
      .filter((p): p is { measuredAt: string; value: number } => p.value !== null);
  }
  return sorted
    .filter((m) => typeof m[metric] === "number")
    .map((m) => ({ measuredAt: m.measuredAt, value: m[metric] as number }));
}
