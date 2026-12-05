import { ADHERENCE_WEIGHTS } from "../constants.js";
import { roundPct } from "./rounding.js";

export interface MacroQuad {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

const isPositiveTarget = (target: number): boolean => Number.isFinite(target) && target > 0;

/**
 * Öğün tamamlama oranı: `min(1, girilen / planlanan) * 100` (yuvarlanmamış).
 *
 * AÇIK NOKTA KARARI (spec'te tanımsız): planlanan öğün sayısı 0 ise oran tanımsızdır → `null`.
 */
export function calculateMealCompletionPct(
  loggedMealsCount: number,
  plannedMealsCount: number,
): number | null {
  if (!isPositiveTarget(plannedMealsCount)) return null;
  return Math.min(1, Math.max(0, loggedMealsCount) / plannedMealsCount) * 100;
}

/**
 * Tek metrik için hedef yakınlığı: `max(0, 1 - |tüketilen - hedef| / hedef) * 100` (yuvarlanmamış).
 * Hedefin altında ve üstünde kalmak simetrik cezalandırılır.
 *
 * AÇIK NOKTA KARARI (spec'te tanımsız): hedef 0 (veya negatif/geçersiz) ise bu metrik için
 * diyetisyen hedef tanımlamamış sayılır → `null` döner ve ortalamaya katılmaz.
 * (0'a bölmeyi önler; "yağ hedefi girilmedi" gibi durumlar skoru haksız yere düşürmez.)
 */
export function calculateProximityPct(consumed: number, target: number): number | null {
  if (!isPositiveTarget(target)) return null;
  return Math.max(0, 1 - Math.abs(consumed - target) / target) * 100;
}

/**
 * Kalori ve P/K/Y yakınlıklarının ortalaması (yuvarlanmamış).
 * Yalnızca hedefi > 0 olan metrikler ortalamaya girer; hiçbiri yoksa `null`.
 */
export function calculateMacroProximityPct(consumed: MacroQuad, targets: MacroQuad): number | null {
  const values = (["kcal", "protein", "carbs", "fat"] as const)
    .map((k) => calculateProximityPct(consumed[k], targets[k]))
    .filter((v): v is number => v !== null);
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export interface AdherenceInput {
  loggedMealsCount: number;
  plannedMealsCount: number;
  consumed: MacroQuad;
  targets: MacroQuad;
}

export interface AdherenceResult {
  /** Tam sayıya yuvarlanmış öğün tamamlama yüzdesi veya `null`. */
  mealCompletionPct: number | null;
  /** Tam sayıya yuvarlanmış kalori & makro yakınlık yüzdesi veya `null`. */
  macroProximityPct: number | null;
  /** 0–100 arası günlük uyum skoru veya hesaplanamıyorsa `null`. */
  adherencePct: number | null;
}

/**
 * Günlük uyum skoru: `round(0.40 * öğün_tamamlama + 0.60 * makro_yakınlık)`.
 * Bileşenler yuvarlanmadan birleştirilir; yuvarlama yalnızca sonda bir kez yapılır.
 *
 * AÇIK NOKTA KARARI (spec'te tanımsız):
 * - İki bileşen de tanımlıysa formül aynen uygulanır.
 * - Yalnızca biri tanımlıysa (plan yok ya da hiç hedef yok) ağırlık o bileşene devredilir.
 * - İkisi de tanımsızsa skor `null` olur ve klinik ortalamasına katılmaz.
 */
export function calculateAdherenceScore(input: AdherenceInput): AdherenceResult {
  const meal = calculateMealCompletionPct(input.loggedMealsCount, input.plannedMealsCount);
  const macro = calculateMacroProximityPct(input.consumed, input.targets);

  let adherence: number | null;
  if (meal !== null && macro !== null) {
    adherence = ADHERENCE_WEIGHTS.mealCompletion * meal + ADHERENCE_WEIGHTS.macroProximity * macro;
  } else {
    adherence = meal ?? macro;
  }

  return {
    mealCompletionPct: meal === null ? null : roundPct(meal),
    macroProximityPct: macro === null ? null : roundPct(macro),
    adherencePct: adherence === null ? null : Math.min(100, Math.max(0, roundPct(adherence))),
  };
}

/**
 * Klinik geneli günlük uyum (Dashboard KPI): o günün SUMMARY kayıtlarındaki
 * `adherencePct` değerlerinin ortalaması. `null` skorlar ortalamaya katılmaz; hiç değer yoksa `null`.
 */
export function calculateClinicAverageAdherence(
  values: readonly (number | null | undefined)[],
): number | null {
  const valid = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (valid.length === 0) return null;
  return roundPct(valid.reduce((a, b) => a + b, 0) / valid.length);
}
