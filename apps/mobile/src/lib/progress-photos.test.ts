import { describe, expect, it } from "vitest";
import { defaultComparison, longDateLabel, missingAngles, sessionCaption } from "./progress-photos";

const sessions = [{ date: "2027-01-04" }, { date: "2026-12-10" }, { date: "2026-12-07" }];

describe("gelişim fotoğrafı yardımcıları", () => {
  it("tarih etiketleri Türkçe ve uzun biçimde", () => {
    expect(longDateLabel("2026-12-07")).toBe("7 Aralık 2026");
  });

  it("ilk kayıt Başlangıç, sonrakiler gün/hafta; danışan etiketi önceliklidir", () => {
    expect(sessionCaption({ date: "2026-12-07" }, sessions)).toBe("Başlangıç");
    expect(sessionCaption({ date: "2026-12-10" }, sessions)).toBe("3. gün");
    expect(sessionCaption({ date: "2027-01-04" }, sessions)).toBe("Hafta 4");
    expect(sessionCaption({ date: "2027-01-04", label: "Bayram sonrası" }, sessions)).toBe("Bayram sonrası");
  });

  it("karşılaştırma varsayılanı en eski ↔ en yeni; tek kayıtta yok", () => {
    expect(defaultComparison(sessions)).toEqual({ before: "2026-12-07", after: "2027-01-04" });
    expect(defaultComparison([{ date: "2026-12-07" }])).toEqual({ before: null, after: null });
  });

  it("eksik açı slotları", () => {
    expect(missingAngles(undefined)).toEqual(["FRONT", "SIDE", "BACK"]);
    expect(missingAngles({ photos: { SIDE: {} as never } })).toEqual(["FRONT", "BACK"]);
  });
});
