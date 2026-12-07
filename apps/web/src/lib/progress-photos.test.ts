import { describe, expect, it } from "vitest";
import { defaultComparison, photoDateLabel, watermarkText } from "./progress-photos";

describe("gelişim fotoğrafı filigranı ve karşılaştırma", () => {
  it("filigran danışan adı, fotoğraf tarihi ve diyetisyeni içerir", () => {
    expect(photoDateLabel("2026-12-07")).toBe("7 Aralık 2026");
    expect(
      watermarkText({ clientName: "Ali Demir", date: "2026-12-07", dietitianName: "Dyt. Ece Yıldız" }),
    ).toBe("Ali Demir · 7 Aralık 2026 · Dyt. Ece Yıldız · NutFeat Gizli");
    expect(watermarkText({ clientName: "Ali", date: "2026-12-07", dietitianName: " " })).toContain(
      "Diyetisyen",
    );
  });

  it("varsayılan karşılaştırma en eski ↔ en yeni", () => {
    expect(
      defaultComparison([{ date: "2026-12-07" }, { date: "2027-01-04" }, { date: "2026-12-20" }]),
    ).toEqual({
      before: "2026-12-07",
      after: "2027-01-04",
    });
    expect(defaultComparison([])).toEqual({ before: null, after: null });
  });
});
