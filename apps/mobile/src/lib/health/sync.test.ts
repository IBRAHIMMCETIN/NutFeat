import { describe, expect, it } from "vitest";
import { MAX_DAILY_STEPS, stepsToSync, todayRange } from "./sync";

describe("adım senkronu", () => {
  it("cihaz değeri büyükse onu gönderir", () => {
    expect(stepsToSync(3200, 5400)).toBe(5400);
    expect(stepsToSync(null, 1200)).toBe(1200);
    expect(stepsToSync(undefined, 1200.6)).toBe(1201);
  });

  it("manuel girilen daha yüksek veya eşit değeri ezmez", () => {
    expect(stepsToSync(9000, 5400)).toBeNull();
    expect(stepsToSync(5400, 5400)).toBeNull();
  });

  it("okunamayan / sıfır / geçersiz cihaz değerini yok sayar ve üst sınırı uygular", () => {
    expect(stepsToSync(100, null)).toBeNull();
    expect(stepsToSync(100, 0)).toBeNull();
    expect(stepsToSync(100, Number.NaN)).toBeNull();
    expect(stepsToSync(0, 250_000)).toBe(MAX_DAILY_STEPS);
  });

  it("bugünün aralığı yerel gece yarısından başlar", () => {
    const now = new Date(2026, 11, 6, 14, 30);
    const { start, end } = todayRange(now);
    expect([start.getHours(), start.getMinutes(), start.getDate()]).toEqual([0, 0, 6]);
    expect(end).toBe(now);
  });
});
