import { describe, expect, it } from "vitest";
import { calculateMeasurementDeltas, calculateTanitaDeltas, measurementTotalChange } from "../src/index.js";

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

describe("calculateMeasurementDeltas", () => {
  it("alan bazında bir önceki değere göre fark hesaplar; eksik alanları atlar", () => {
    const result = calculateMeasurementDeltas([
      { measuredAt: "2026-11-10", weightKg: 79.4, waistCm: 88 },
      { measuredAt: "2026-11-01", weightKg: 80, bodyFatPct: 25, waistCm: 90 },
      { measuredAt: "2026-11-20", weightKg: 78.9, bodyFatPct: 24.1 },
    ]);
    expect(result.map((r) => r.measuredAt)).toEqual(["2026-11-01", "2026-11-10", "2026-11-20"]);
    expect(result[0]?.delta).toEqual({});
    expect(result[1]?.delta).toEqual({ weightKg: -0.6, waistCm: -2 });
    expect(result[2]?.delta).toEqual({ weightKg: -0.5, bodyFatPct: -0.9 });
  });

  it("aynı gündeki ölçümleri oluşturulma anına göre sıralar", () => {
    const result = calculateMeasurementDeltas([
      { measuredAt: "2026-11-01", createdAt: "2026-11-01T10:00:00Z", weightKg: 79 },
      { measuredAt: "2026-11-01", createdAt: "2026-11-01T08:00:00Z", weightKg: 80 },
    ]);
    expect(result[1]?.delta).toEqual({ weightKg: -1 });
  });
});

describe("measurementTotalChange", () => {
  it("ilk ve son değer arasındaki farkı yalnızca iki uçta da varsa döner", () => {
    expect(
      measurementTotalChange([
        { measuredAt: "2026-10-01", weightKg: 82, hipCm: 104 },
        { measuredAt: "2026-11-01", weightKg: 80.5, bodyFatPct: 24 },
        { measuredAt: "2026-12-01", weightKg: 79.2, hipCm: 101.5 },
      ]),
    ).toEqual({ weightKg: -2.8, hipCm: -2.5 });
  });
});

describe("measurementTotalChange — işaret ve sıra", () => {
  it("aynı gün girilen ölçümlerde kayıt zamanına göre son - ilk hesaplar (tabloyla tutarlı)", () => {
    // DynamoDB'den rastgele kimlik sırasıyla gelse bile işaret tersine dönmemeli.
    const items = [
      { measuredAt: "2026-12-05", createdAt: "2026-12-05T10:00:00.000Z", weightKg: 81.2, muscleMassKg: 63.4 },
      { measuredAt: "2026-12-05", createdAt: "2026-12-05T08:00:00.000Z", weightKg: 82, muscleMassKg: 63 },
    ];
    expect(measurementTotalChange(items)).toEqual({ weightKg: -0.8, muscleMassKg: 0.4 });
    const rows = calculateMeasurementDeltas(items);
    expect(rows[rows.length - 1]!.delta).toEqual({ weightKg: -0.8, muscleMassKg: 0.4 });
  });
});
