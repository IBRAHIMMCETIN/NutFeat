import { describe, expect, it } from "vitest";
import {
  dayProgress,
  filterClients,
  groupAppointments,
  pendingReviewSummary,
  localDateTimeToIso,
  parseDecimalTr,
  relativeTimeTr,
  searchKey,
} from "./clinic";

const now = new Date("2026-12-07T15:00:00.000Z");

describe("relativeTimeTr", () => {
  it("göreli zamanı Türkçe yazar", () => {
    expect(relativeTimeTr(null, now)).toBe("Kayıt yok");
    expect(relativeTimeTr("2026-12-07T14:59:40.000Z", now)).toBe("Az önce");
    expect(relativeTimeTr("2026-12-07T14:48:00.000Z", now)).toBe("12 dk önce");
    expect(relativeTimeTr("2026-12-07T12:00:00.000Z", now)).toBe("3 sa önce");
    expect(relativeTimeTr("2026-12-06T10:00:00.000Z", now)).toBe("Dün");
    expect(relativeTimeTr("2026-12-03T10:00:00.000Z", now)).toBe("4 gün önce");
  });
});

describe("dayProgress", () => {
  it("su/adım/uyku yüzdelerini hesaplar; kayıt yoksa sıfır", () => {
    const p = dayProgress(
      {
        waterConsumedMl: 1250,
        waterTargetMl: 2500,
        sleepDurationHours: 7.5,
        steps: 12_000,
        targetSteps: 10_000,
        adherencePct: 80,
      },
      { waterMl: 2000 },
    );
    expect(p.water.pct).toBe(50);
    expect(p.steps.pct).toBe(100);
    expect(p.sleep.pct).toBe(100);
    const empty = dayProgress(null, { waterMl: 2000, steps: 6000 });
    expect(empty.water).toEqual({ current: 0, target: 2000, pct: 0 });
    expect(empty.steps.target).toBe(6000);
  });
});

describe("filterClients", () => {
  const day = { waterConsumedMl: 0, waterTargetMl: 2000, sleepDurationHours: null, adherencePct: 40 };
  const items = [
    {
      fullName: "Şükrü Öztürk",
      goal: "LOSE_WEIGHT" as const,
      day,
      insights: { lastActivityAt: "2026-12-07T09:00:00.000Z" },
    },
    { fullName: "Ayşe Kaya", day: null, insights: { lastActivityAt: "2026-12-01T09:00:00.000Z" } },
    {
      fullName: "Ali Demir",
      day: { ...day, adherencePct: 90 },
      insights: { lastActivityAt: "2026-12-07T12:00:00.000Z" },
    },
  ];
  const opts = { query: "", filter: "ALL" as const, now, today: "2026-12-07" };

  it("Türkçe karakter duyarsız arar ve son aktiviteye göre sıralar", () => {
    expect(searchKey("ŞÜKRÜ Işık")).toBe("sukru isik");
    expect(filterClients(items, { ...opts, query: "sukru" }).map((c) => c.fullName)).toEqual([
      "Şükrü Öztürk",
    ]);
    expect(filterClients(items, opts).map((c) => c.fullName)).toEqual([
      "Ali Demir",
      "Şükrü Öztürk",
      "Ayşe Kaya",
    ]);
  });

  it("hızlı filtreler: bugün aktif, takip gerekli, düşük uyum", () => {
    expect(filterClients(items, { ...opts, filter: "ACTIVE_TODAY" }).map((c) => c.fullName)).toEqual([
      "Ali Demir",
      "Şükrü Öztürk",
    ]);
    expect(filterClients(items, { ...opts, filter: "NEEDS_ATTENTION" }).map((c) => c.fullName)).toEqual([
      "Ayşe Kaya",
    ]);
    expect(filterClients(items, { ...opts, filter: "LOW_ADHERENCE" }).map((c) => c.fullName)).toEqual([
      "Şükrü Öztürk",
    ]);
  });
});

describe("groupAppointments", () => {
  it("bugün / yaklaşan / geçmiş olarak ayırır", () => {
    const local = (d: number, h: number) => new Date(2026, 11, d, h, 0).toISOString();
    const ref = new Date(2026, 11, 7, 12, 0);
    const g = groupAppointments(
      [
        { scheduledAt: local(8, 10), status: "SCHEDULED" },
        { scheduledAt: local(7, 9), status: "COMPLETED" },
        { scheduledAt: local(6, 9), status: "COMPLETED" },
        { scheduledAt: local(7, 16), status: "SCHEDULED" },
      ],
      ref,
    );
    expect(g.today.map((a) => a.scheduledAt)).toEqual([local(7, 9), local(7, 16)]);
    expect(g.upcoming).toHaveLength(1);
    expect(g.past).toHaveLength(1);
  });
});

describe("form girdileri", () => {
  it("yerel tarih/saati UTC ISO'ya çevirir; geçersizi reddeder", () => {
    expect(localDateTimeToIso("08.12.2026", "14:30")).toBe(new Date(2026, 11, 8, 14, 30).toISOString());
    expect(localDateTimeToIso("31.02.2026", "10:00")).toBeNull();
    expect(localDateTimeToIso("08.12.2026", "25:00")).toBeNull();
  });

  it("ondalık virgülü kabul eder", () => {
    expect(parseDecimalTr("80,5")).toBe(80.5);
    expect(parseDecimalTr(" ")).toBeUndefined();
    expect(parseDecimalTr("abc")).toBeNaN();
  });
});

describe("pendingReviewSummary (Bekleyen Öğün & Tahlil KPI)", () => {
  it("öğün ve tahlil sayılarını birlikte gösterir", () => {
    expect(pendingReviewSummary({ count: 3, capped: false }, { count: 1, capped: false })).toEqual({
      value: "4",
      hint: "3 öğün · 1 tahlil",
      a11y: "3 bekleyen öğün, 1 bekleyen tahlil",
    });
  });
  it("sayfa sınırına takılan sayıda + ekler", () => {
    const s = pendingReviewSummary({ count: 50, capped: true }, { count: 2, capped: false });
    expect(s.value).toBe("52+");
    expect(s.hint).toBe("50+ öğün · 2 tahlil");
  });
  it("biri yüklenmemişken — gösterir, ikisi de yoksa —", () => {
    expect(pendingReviewSummary({ count: 2, capped: false }, null).hint).toBe("2 öğün · — tahlil");
    expect(pendingReviewSummary(null, null).value).toBe("—");
  });
});
