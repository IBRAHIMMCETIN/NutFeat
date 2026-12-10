import { describe, expect, it } from "vitest";
import { clinicButtonColors, consentButtonColors, contrastRatio } from "./consent-colors";

describe("KVKK taahhüt 'Onaylıyorum' düğmesi", () => {
  it("aktif ve basılı durumda krem yazı koyu bronz zeminde yüksek kontrastlı (≥ 4.5)", () => {
    expect(
      contrastRatio(consentButtonColors.active.fg, consentButtonColors.active.bg),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(consentButtonColors.pressed.fg, consentButtonColors.pressed.bg),
    ).toBeGreaterThanOrEqual(4.5);
  });
  it("pasif durumda beyaz/krem sayfa zemininden ayırt edilir ve yazı okunur", () => {
    const { bg, fg } = consentButtonColors.inactive;
    expect(bg.toLowerCase()).not.toBe("#ffffff");
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(bg, "#FFFFFF")).toBeGreaterThan(1.2);
  });
});

describe("Klinik Modu aksiyon düğmeleri (Yorumla ve Onayla vb.)", () => {
  it("birincil düğme istenen bronz dolgu + krem yazı paletini kullanır", () => {
    expect(clinicButtonColors.primary.active).toMatchObject({ bg: "#8C6D46", fg: "#FDFBF7" });
    expect(clinicButtonColors.primary.inactive).toEqual({ bg: "#EAE0D2", fg: "#8A7B6A", border: "#D5C7B4" });
  });
  for (const [variant, states] of Object.entries(clinicButtonColors)) {
    it(`${variant}: hiçbir durumda beyaz-üzeri-beyaz değil, yazı okunur`, () => {
      for (const [state, c] of Object.entries(states)) {
        expect(c.fg.toLowerCase(), `${variant}.${state}`).not.toBe(c.bg.toLowerCase());
        expect(contrastRatio(c.fg, c.bg), `${variant}.${state}`).toBeGreaterThanOrEqual(
          state === "inactive" ? 3 : 4.5,
        );
        // Krem kart zemininden (#FDFBF7) dolgu ya da çerçeveyle ayrışır.
        expect(Math.max(contrastRatio(c.bg, "#FDFBF7"), contrastRatio(c.border, "#FDFBF7"))).toBeGreaterThan(
          1.2,
        );
      }
    });
  }
});
