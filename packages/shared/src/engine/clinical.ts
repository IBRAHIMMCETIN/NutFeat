import type { ActivityLevel, Gender, NutritionGoal } from "../domain/enums.js";

/**
 * Klinik kalori & makro öneri motoru (saf fonksiyonlar).
 *
 * - BMR: güncel ölçümde vücut yağ oranı / yağsız kütle varsa **Katch-McArdle**
 *   (`370 + 21.6 × LBM`), yoksa **Mifflin-St Jeor** (`10×kg + 6.25×cm − 5×yaş + s`, s: erkek +5, kadın −161).
 * - TDEE = BMR × aktivite katsayısı.
 * - Hedef kalori: yağ kaybında TDEE'nin %20'si (en fazla 500 kcal) açık, BMR altına inmez;
 *   koruma = TDEE; kas kazanımı +300; kilo alma +450.
 * - Makrolar: protein g/kg (LBM varsa LBM, yoksa vücut ağırlığı), yağ kalorinin %25–30'u
 *   (en az 0,6 g/kg), kalan kalori karbonhidrat. Kalori tam sayı, gramlar tam sayı.
 */

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  ACTIVE: 1.725,
  VERY_ACTIVE: 1.9,
};

export const GOAL_KCAL_SURPLUS: Record<Exclude<NutritionGoal, "FAT_LOSS">, number> = {
  MAINTENANCE: 0,
  MUSCLE_GAIN: 300,
  WEIGHT_GAIN: 450,
};

/** Yağ kaybında TDEE'nin yüzde kaçı kadar açık verilir ve açığın üst sınırı. */
export const FAT_LOSS_DEFICIT_PCT = 0.2;
export const FAT_LOSS_MAX_DEFICIT_KCAL = 500;

/** Protein (g/kg): yağsız kütle biliniyorsa LBM başına, değilse vücut ağırlığı başına. */
export const PROTEIN_G_PER_KG: Record<NutritionGoal, { lbm: number; bodyWeight: number }> = {
  FAT_LOSS: { lbm: 2.2, bodyWeight: 1.8 },
  MAINTENANCE: { lbm: 1.8, bodyWeight: 1.6 },
  MUSCLE_GAIN: { lbm: 2.2, bodyWeight: 2.0 },
  WEIGHT_GAIN: { lbm: 2.0, bodyWeight: 1.6 },
};

/** Yağın toplam kaloriye oranı ve güvenli alt sınır (g/kg vücut ağırlığı). */
export const FAT_KCAL_SHARE: Record<NutritionGoal, number> = {
  FAT_LOSS: 0.25,
  MAINTENANCE: 0.3,
  MUSCLE_GAIN: 0.25,
  WEIGHT_GAIN: 0.3,
};
export const MIN_FAT_G_PER_KG = 0.6;
/** Proteinin toplam kalorideki payı bu oranı aşmaz (aşırı kilolu ve LBM'si bilinmeyen danışanlar için). */
export const MAX_PROTEIN_KCAL_SHARE = 0.35;

const KCAL_PER_G = { protein: 4, carbs: 4, fat: 9 } as const;

export type BmrFormula = "KATCH_MCARDLE" | "MIFFLIN_ST_JEOR";

export interface ClinicalProfileInput {
  gender?: Gender | null;
  birthDate?: string | null;
  heightCm?: number | null;
  activityLevel?: ActivityLevel | null;
  goal?: NutritionGoal | null;
}

export interface ClinicalMeasurementInput {
  weightKg: number;
  /** Vücut yağ oranı (%). Tanita'da `bodyFatPct`. */
  bodyFatPct?: number | null;
  /** Yağ kütlesi (kg). */
  bodyFatKg?: number | null;
  /** Doğrudan yağsız kütle (kg). */
  leanBodyMassKg?: number | null;
}

export type ClinicalMissingField =
  | "weightKg"
  | "gender"
  | "birthDate"
  | "heightCm"
  | "activityLevel"
  | "goal";

export interface ClinicalNutritionTargets {
  formula: BmrFormula;
  ageYears: number | null;
  weightKg: number;
  leanBodyMassKg: number | null;
  activityFactor: number;
  bmrKcal: number;
  tdeeKcal: number;
  targetKcal: number;
  /** Hedef kalorinin TDEE'ye göre farkı (açık negatif). */
  kcalAdjustment: number;
  /** Yağ kaybı açığı BMR alt sınırına takıldıysa `true`. */
  bmrFloorApplied: boolean;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export type ClinicalNutritionResult =
  | { ok: true; targets: ClinicalNutritionTargets }
  | { ok: false; missing: ClinicalMissingField[] };

/** Doğum tarihinden (YYYY-MM-DD) referans güne göre tam yaş. */
export function ageFromBirthDate(birthDate: string, referenceDate: string): number {
  const [by, bm, bd] = birthDate.split("-").map(Number) as [number, number, number];
  const [ry, rm, rd] = referenceDate.split("-").map(Number) as [number, number, number];
  let age = ry - by;
  if (rm < bm || (rm === bm && rd < bd)) age--;
  return age;
}

/** Ölçümden yağsız kütle (kg): doğrudan LBM > yağ kütlesi > yağ oranı. Geçersizse `null`. */
export function leanBodyMassOf(m: ClinicalMeasurementInput): number | null {
  const valid = (lbm: number) => (lbm > 0 && lbm < m.weightKg ? lbm : null);
  if (typeof m.leanBodyMassKg === "number") return valid(m.leanBodyMassKg);
  if (typeof m.bodyFatKg === "number") return valid(m.weightKg - m.bodyFatKg);
  if (typeof m.bodyFatPct === "number" && m.bodyFatPct > 0 && m.bodyFatPct < 80) {
    return valid(m.weightKg * (1 - m.bodyFatPct / 100));
  }
  return null;
}

export function katchMcArdleBmr(leanBodyMassKg: number): number {
  return 370 + 21.6 * leanBodyMassKg;
}

export function mifflinStJeorBmr(
  weightKg: number,
  heightCm: number,
  ageYears: number,
  gender: Gender,
): number {
  // Cinsiyet belirtilmemişse erkek (+5) ve kadın (−161) sabitlerinin ortalaması kullanılır.
  const s = gender === "MALE" ? 5 : gender === "FEMALE" ? -161 : -78;
  return 10 * weightKg + 6.25 * heightCm - 5 * ageYears + s;
}

/**
 * Danışan profili + güncel ölçümden klinik hedefleri hesaplar. Eksik veri varsa hesap yapılmaz,
 * eksik alanlar döner (`ok: false`). `referenceDate` yaş hesabı için kullanılır (YYYY-MM-DD).
 */
export function calculateClinicalNutritionTargets(
  profile: ClinicalProfileInput,
  measurement: ClinicalMeasurementInput | null | undefined,
  referenceDate: string,
): ClinicalNutritionResult {
  const missing: ClinicalMissingField[] = [];
  const weightKg = measurement && measurement.weightKg > 0 ? measurement.weightKg : null;
  if (weightKg === null) missing.push("weightKg");
  if (!profile.activityLevel) missing.push("activityLevel");
  if (!profile.goal) missing.push("goal");

  const lbm = measurement && weightKg !== null ? leanBodyMassOf(measurement) : null;
  const ageYears = profile.birthDate ? ageFromBirthDate(profile.birthDate, referenceDate) : null;
  if (lbm === null) {
    // Mifflin-St Jeor için yaş, boy ve cinsiyet gerekir.
    if (!profile.gender) missing.push("gender");
    if (ageYears === null) missing.push("birthDate");
    if (!profile.heightCm) missing.push("heightCm");
  }
  if (missing.length > 0 || weightKg === null || !profile.activityLevel || !profile.goal) {
    return { ok: false, missing };
  }

  const formula: BmrFormula = lbm !== null ? "KATCH_MCARDLE" : "MIFFLIN_ST_JEOR";
  const bmrRaw =
    lbm !== null
      ? katchMcArdleBmr(lbm)
      : mifflinStJeorBmr(weightKg, profile.heightCm!, ageYears!, profile.gender!);
  const bmrKcal = Math.round(bmrRaw);
  const activityFactor = ACTIVITY_FACTORS[profile.activityLevel];
  const tdeeKcal = Math.round(bmrRaw * activityFactor);

  let targetKcal: number;
  let bmrFloorApplied = false;
  if (profile.goal === "FAT_LOSS") {
    const deficit = Math.min(tdeeKcal * FAT_LOSS_DEFICIT_PCT, FAT_LOSS_MAX_DEFICIT_KCAL);
    targetKcal = Math.round(tdeeKcal - deficit);
    if (targetKcal < bmrKcal) {
      targetKcal = bmrKcal;
      bmrFloorApplied = true;
    }
  } else {
    targetKcal = tdeeKcal + GOAL_KCAL_SURPLUS[profile.goal];
  }

  const proteinRate = PROTEIN_G_PER_KG[profile.goal];
  let proteinG = lbm !== null ? lbm * proteinRate.lbm : weightKg * proteinRate.bodyWeight;
  proteinG = Math.min(proteinG, (targetKcal * MAX_PROTEIN_KCAL_SHARE) / KCAL_PER_G.protein);
  proteinG = Math.round(proteinG);

  let fatG = Math.round(
    Math.max((targetKcal * FAT_KCAL_SHARE[profile.goal]) / KCAL_PER_G.fat, weightKg * MIN_FAT_G_PER_KG),
  );
  let carbsKcal = targetKcal - proteinG * KCAL_PER_G.protein - fatG * KCAL_PER_G.fat;
  if (carbsKcal < 0) {
    // Çok düşük kalorili/çok ağır danışan: yağ kalan kaloriye indirilir, karbonhidrat 0.
    fatG = Math.max(0, Math.floor((targetKcal - proteinG * KCAL_PER_G.protein) / KCAL_PER_G.fat));
    carbsKcal = 0;
  }
  const carbsG = Math.round(carbsKcal / KCAL_PER_G.carbs);

  return {
    ok: true,
    targets: {
      formula,
      ageYears,
      weightKg,
      leanBodyMassKg: lbm === null ? null : Math.round(lbm * 10) / 10,
      activityFactor,
      bmrKcal,
      tdeeKcal,
      targetKcal,
      kcalAdjustment: targetKcal - tdeeKcal,
      bmrFloorApplied,
      proteinG,
      carbsG,
      fatG,
    },
  };
}

/** En çok bu kadar gün eski bir vücut yağı ölçümü, daha yeni kilo ölçümüyle birlikte kullanılır. */
export const BODY_FAT_MAX_AGE_DAYS = 45;

interface MeasurementPick {
  measuredAt: string;
  createdAt?: string;
  weightKg: number;
  bodyFatPct?: number;
  bodyFatKg?: number;
}

const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/**
 * Hesaplamada kullanılacak güncel ölçüm: kilo en son ölçümden; vücut yağı ise yağ verisi içeren
 * en son ölçümden (son kilo ölçümünden en fazla {@link BODY_FAT_MAX_AGE_DAYS} gün önceyse).
 * Yağ kütlesi (kg) eski kiloya bağlı olduğundan yalnızca aynı ölçümdeyse kullanılır.
 */
export function selectClinicalMeasurement(
  measurements: readonly MeasurementPick[],
): (ClinicalMeasurementInput & { measuredAt: string; bodyFatMeasuredAt: string | null }) | null {
  if (measurements.length === 0) return null;
  const sorted = [...measurements].sort(
    (a, b) =>
      b.measuredAt.localeCompare(a.measuredAt) || (b.createdAt ?? "").localeCompare(a.createdAt ?? ""),
  );
  const latest = sorted[0]!;
  const fatSource = sorted.find(
    (m) => typeof m.bodyFatPct === "number" || (m === latest && typeof m.bodyFatKg === "number"),
  );
  const fatUsable =
    fatSource !== undefined && daysBetween(fatSource.measuredAt, latest.measuredAt) <= BODY_FAT_MAX_AGE_DAYS;
  return {
    measuredAt: latest.measuredAt,
    weightKg: latest.weightKg,
    bodyFatPct: fatUsable ? (fatSource.bodyFatPct ?? null) : null,
    bodyFatKg: fatUsable && fatSource === latest ? (latest.bodyFatKg ?? null) : null,
    bodyFatMeasuredAt: fatUsable ? fatSource.measuredAt : null,
  };
}
