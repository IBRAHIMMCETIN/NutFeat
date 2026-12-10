import { roundMacro } from "./rounding.js";

export interface TanitaPoint {
  measuredAt: string;
  weightKg: number;
  muscleMassKg: number;
  bodyFatPct: number;
}

export interface TanitaDelta {
  weightKg: number;
  muscleMassKg: number;
  bodyFatPct: number;
}

export type TanitaWithDelta<T extends TanitaPoint> = T & { delta: TanitaDelta | null };

/**
 * Ölçümleri tarihe göre (eskiden yeniye) sıralar ve her birine bir önceki ölçüme göre
 * farkı (Δ, 1 ondalık) ekler. İlk ölçümün farkı `null`dır.
 */
export function calculateTanitaDeltas<T extends TanitaPoint>(
  measurements: readonly T[],
): TanitaWithDelta<T>[] {
  const sorted = [...measurements].sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
  return sorted.map((m, i) => {
    const prev = i > 0 ? sorted[i - 1] : undefined;
    return {
      ...m,
      delta: prev
        ? {
            weightKg: roundMacro(m.weightKg - prev.weightKg),
            muscleMassKg: roundMacro(m.muscleMassKg - prev.muscleMassKg),
            bodyFatPct: roundMacro(m.bodyFatPct - prev.bodyFatPct),
          }
        : null,
    };
  });
}

/** Vücut ölçümünde farkı izlenen alanlar (danışan/diyetisyen grafikleri). */
export const MEASUREMENT_METRICS = [
  "weightKg",
  "bodyFatPct",
  "muscleMassKg",
  "bodyWaterPct",
  "waistCm",
  "hipCm",
  "bodyFatKg",
  "visceralFatRating",
  "bmrKcal",
  "metabolicAge",
  "boneMassKg",
  "chestCm",
  "armCm",
  "thighCm",
  "neckCm",
] as const;
export type MeasurementMetric = (typeof MEASUREMENT_METRICS)[number];

export interface MeasurementMetricMeta {
  label: string;
  /** Form etiketi (birimli). */
  formLabel: string;
  unit: string;
  /** Azalması olumlu mu (fark göstergesinin rengi)? */
  goodWhenDown: boolean;
  /** Tam sayı alan (BMR, metabolik yaş). */
  integer?: boolean;
  group: "composition" | "circumference";
}

/** Grafik, geçmiş tablosu ve formlarda ortak alan sözlüğü (web + mobil danışan + klinik modu). */
export const MEASUREMENT_METRIC_META: Record<MeasurementMetric, MeasurementMetricMeta> = {
  weightKg: { label: "Kilo", formLabel: "Kilo (kg)", unit: "kg", goodWhenDown: true, group: "composition" },
  bodyFatPct: {
    label: "Yağ oranı",
    formLabel: "Vücut yağ oranı (%)",
    unit: "%",
    goodWhenDown: true,
    group: "composition",
  },
  bodyFatKg: {
    label: "Yağ kütlesi",
    formLabel: "Yağ kütlesi (kg)",
    unit: "kg",
    goodWhenDown: true,
    group: "composition",
  },
  muscleMassKg: {
    label: "Kas",
    formLabel: "Kas kütlesi (kg)",
    unit: "kg",
    goodWhenDown: false,
    group: "composition",
  },
  bodyWaterPct: {
    label: "Vücut sıvısı",
    formLabel: "Vücut sıvı oranı (%)",
    unit: "%",
    goodWhenDown: false,
    group: "composition",
  },
  visceralFatRating: {
    label: "İç organ yağı",
    formLabel: "İç organ yağlanması",
    unit: "",
    goodWhenDown: true,
    group: "composition",
  },
  bmrKcal: {
    label: "BMR",
    formLabel: "Bazal metabolizma (kcal)",
    unit: "kcal",
    goodWhenDown: false,
    integer: true,
    group: "composition",
  },
  metabolicAge: {
    label: "Metabolik yaş",
    formLabel: "Metabolik yaş",
    unit: "yaş",
    goodWhenDown: true,
    integer: true,
    group: "composition",
  },
  boneMassKg: {
    label: "Kemik",
    formLabel: "Kemik kütlesi (kg)",
    unit: "kg",
    goodWhenDown: false,
    group: "composition",
  },
  waistCm: {
    label: "Bel",
    formLabel: "Bel çevresi (cm)",
    unit: "cm",
    goodWhenDown: true,
    group: "circumference",
  },
  hipCm: {
    label: "Kalça",
    formLabel: "Kalça çevresi (cm)",
    unit: "cm",
    goodWhenDown: true,
    group: "circumference",
  },
  chestCm: {
    label: "Göğüs",
    formLabel: "Göğüs çevresi (cm)",
    unit: "cm",
    goodWhenDown: true,
    group: "circumference",
  },
  armCm: {
    label: "Kol",
    formLabel: "Kol çevresi (cm)",
    unit: "cm",
    goodWhenDown: true,
    group: "circumference",
  },
  thighCm: {
    label: "Bacak",
    formLabel: "Bacak (uyluk) çevresi (cm)",
    unit: "cm",
    goodWhenDown: true,
    group: "circumference",
  },
  neckCm: {
    label: "Boyun",
    formLabel: "Boyun çevresi (cm)",
    unit: "cm",
    goodWhenDown: true,
    group: "circumference",
  },
};

/** Beden kitle indeksi: kg / m² (1 ondalık). Boy veya kilo yoksa `null`. */
export function bmiOf(
  weightKg: number | null | undefined,
  heightCm: number | null | undefined,
): number | null {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) return null;
  const m = heightCm / 100;
  return roundMacro(weightKg / (m * m));
}

/** DSÖ BKİ sınıfı (yetişkin). */
export function bmiCategoryTr(bmi: number): string {
  if (bmi < 18.5) return "Zayıf";
  if (bmi < 25) return "Normal";
  if (bmi < 30) return "Fazla kilolu";
  if (bmi < 35) return "Obez (1. derece)";
  if (bmi < 40) return "Obez (2. derece)";
  return "Obez (3. derece)";
}

export type MeasurementLike = { measuredAt: string; createdAt?: string } & Partial<
  Record<MeasurementMetric, number>
>;

export type MeasurementDeltas = Partial<Record<MeasurementMetric, number>>;

/** Kronolojik sıralama: önce ölçüm tarihi, aynı günde kayıt zamanı (eskiden yeniye). */
export function compareMeasurementsChronologically(a: MeasurementLike, b: MeasurementLike): number {
  return a.measuredAt.localeCompare(b.measuredAt) || (a.createdAt ?? "").localeCompare(b.createdAt ?? "");
}

/**
 * Ölçümleri eskiden yeniye sıralar; her ölçüme, o alanı içeren bir önceki ölçüme göre farkı
 * (1 ondalık) ekler. Kaynak (Tanita/ev ölçümü) fark etmeksizin alan bazında ilerler: ev ölçümünde
 * yağ oranı yoksa yağ farkı bir önceki Tanita'ya göre değil, alanın son değerine göre hesaplanır.
 */
export function calculateMeasurementDeltas<T extends MeasurementLike>(
  measurements: readonly T[],
): (T & { delta: MeasurementDeltas })[] {
  const sorted = [...measurements].sort(compareMeasurementsChronologically);
  const last: MeasurementDeltas = {};
  return sorted.map((m) => {
    const delta: MeasurementDeltas = {};
    for (const metric of MEASUREMENT_METRICS) {
      const value = m[metric];
      if (typeof value !== "number") continue;
      const prev = last[metric];
      if (prev !== undefined) delta[metric] = roundMacro(value - prev);
      last[metric] = value;
    }
    return { ...m, delta };
  });
}

/**
 * İlk ve son ölçüm arasındaki toplam değişim: `son - ilk` (alan en az iki ölçümde varsa).
 * Ölçüm tablosundaki satır farklarıyla aynı kronolojik sırayı kullanır; aynı gün girilen
 * ölçümlerde kayıt zamanı esas alınır, böylece işaret tabloyla hiçbir zaman ters düşmez.
 */
export function measurementTotalChange<T extends MeasurementLike>(
  measurements: readonly T[],
): MeasurementDeltas {
  const out: MeasurementDeltas = {};
  const sorted = [...measurements].sort(compareMeasurementsChronologically);
  for (const metric of MEASUREMENT_METRICS) {
    const values = sorted.map((m) => m[metric]).filter((v): v is number => typeof v === "number");
    if (values.length >= 2) out[metric] = roundMacro(values[values.length - 1]! - values[0]!);
  }
  return out;
}
