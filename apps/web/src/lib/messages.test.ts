import type { Message } from "@nutfeat/shared";
import { describe, expect, it } from "vitest";
import { fmtThreadTime, groupMessagesByDay } from "./messages";

const m = (id: string, createdAt: string): Message => ({
  id,
  tenantId: "t",
  clientId: "c",
  dietitianId: "d",
  senderRole: "CLIENT",
  text: id,
  createdAt,
});

describe("mesaj gruplama", () => {
  it("en yeniden eskiye gelen listeyi eskiden yeniye çevirir, TR gününe göre gruplar ve tekrarı atar", () => {
    const groups = groupMessagesByDay([
      m("c", "2026-12-06T08:00:00.000Z"),
      m("b", "2026-12-05T21:30:00.000Z"), // TR: 6 Aralık 00:30
      m("a", "2026-12-05T20:00:00.000Z"), // TR: 5 Aralık 23:00
      m("c", "2026-12-06T08:00:00.000Z"),
    ]);
    expect(groups.map((g) => [g.day, g.items.map((x) => x.id)])).toEqual([
      ["2026-12-05", ["a"]],
      ["2026-12-06", ["b", "c"]],
    ]);
    expect(groups[1]?.label).toContain("6 Aralık");
  });

  it("konuşma zamanı bugünse saat, değilse gün-ay", () => {
    const now = new Date("2026-12-06T12:00:00.000Z");
    expect(fmtThreadTime("2026-12-06T08:05:00.000Z", now)).toBe("11:05");
    expect(fmtThreadTime("2026-12-04T08:05:00.000Z", now)).toMatch(/4 Ara/);
  });
});
