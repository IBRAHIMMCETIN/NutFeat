import { describe, expect, it } from "vitest";
import { isoToTr, trToIso } from "./date-input";

describe("doğum tarihi girişi", () => {
  it("GG.AA.YYYY ↔ YYYY-MM-DD", () => {
    expect(trToIso("15.06.1990")).toBe("1990-06-15");
    expect(trToIso("5.6.1990")).toBe("1990-06-05");
    expect(trToIso("05/06/1990")).toBe("1990-06-05");
    expect(isoToTr("1990-06-15")).toBe("15.06.1990");
    expect(isoToTr(undefined)).toBe("");
  });
  it("takvimde olmayan veya hatalı tarih null", () => {
    expect(trToIso("31.02.1990")).toBeNull();
    expect(trToIso("1990-06-15")).toBeNull();
    expect(trToIso("abc")).toBeNull();
  });
});
