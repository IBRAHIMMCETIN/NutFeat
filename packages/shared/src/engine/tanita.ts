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
] as const;
export type MeasurementMetric = (typeof MEASUREMENT_METRICS)[number];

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
