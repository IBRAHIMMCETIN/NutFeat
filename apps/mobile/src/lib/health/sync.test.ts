import { describe, expect, it } from "vitest";
import {
  MAX_DAILY_STEPS,
  lastNightRange,
  mergedSleepHours,
  sleepToSync,
  stepsToSync,
  todayRange,
} from "./sync";

describe("uyku senkronu", () => {
  it("kayıt yoksa cihaz değerini 0,1 sa hassasiyetle gönderir", () => {
    expect(sleepToSync(null, 7.26)).toBe(7.3);
    expect(sleepToSync(undefined, 30)).toBe(24);
  });

  it("elle girilmiş (veya kaynağı bilinmeyen) uykuyu asla ezmez", () => {
    expect(sleepToSync({ durationHours: 6, source: "MANUAL" }, 8)).toBeNull();
    expect(sleepToSync({ durationHours: 6 }, 8)).toBeNull();
  });

  it("önceki değer senkrondan geldiyse yalnızca değiştiğinde günceller", () => {
    expect(sleepToSync({ durationHours: 6.5, source: "HEALTH_SYNC" }, 7.2)).toBe(7.2);
    expect(sleepToSync({ durationHours: 7.2, source: "HEALTH_SYNC" }, 7.21)).toBeNull();
  });

  it("okunamayan / sıfır cihaz değerini yok sayar", () => {
    expect(sleepToSync(null, null)).toBeNull();
    expect(sleepToSync(null, 0)).toBeNull();
    expect(sleepToSync(null, Number.NaN)).toBeNull();
  });

  it("çakışan aralıkları birleştirip pencere dışını keser", () => {
    const d = (h: number) => new Date(2026, 11, 5, Math.floor(h), (h % 1) * 60);
    const hours = mergedSleepHours(
      [
        { start: d(23), end: d(27) }, // 23:00 – 03:00
        { start: d(26), end: d(30) }, // 02:00 – 06:00 (çakışan, ör. saat + telefon)
        { start: d(31), end: d(32) }, // 07:00 – 08:00
      ],
      { start: d(18), end: d(31.5) },
    );
    expect(hours).toBeCloseTo(7.5, 5);
    expect(mergedSleepHours([])).toBe(0);
  });

  it("dün gece aralığı dün 18:00'den bugün 14:00'e (veya şimdiye) kadardır", () => {
    const morning = new Date(2026, 11, 6, 9, 15);
    const r = lastNightRange(morning);
    expect([r.start.getDate(), r.start.getHours()]).toEqual([5, 18]);
    expect(r.end).toEqual(morning);
    const evening = lastNightRange(new Date(2026, 11, 6, 21));
    expect([evening.end.getDate(), evening.end.getHours()]).toEqual([6, 14]);
  });
});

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
