import { describe, expect, it } from "vitest";
import { calculateTanitaDeltas } from "../src/index.js";

describe("calculateTanitaDeltas", () => {
  it("tarihe göre sıralar ve bir önceki ölçüme göre Δ hesaplar", () => {
    const result = calculateTanitaDeltas([
      { measuredAt: "2026-11-01", weightKg: 80, muscleMassKg: 30, bodyFatPct: 25 },
      { measuredAt: "2026-10-01", weightKg: 81.2, muscleMassKg: 29.6, bodyFatPct: 25.8 },
    ]);
    expect(result.map((r) => r.measuredAt)).toEqual(["2026-10-01", "2026-11-01"]);
    expect(result[0]?.delta).toBeNull();
    expect(result[1]?.delta).toEqual({ weightKg: -1.2, muscleMassKg: 0.4, bodyFatPct: -0.8 });
  });

  it("boş liste için boş dizi döner", () => {
    expect(calculateTanitaDeltas([])).toEqual([]);
  });
});
