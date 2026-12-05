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
