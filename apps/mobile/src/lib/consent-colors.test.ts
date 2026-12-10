import { describe, expect, it } from "vitest";
import { consentButtonColors, contrastRatio } from "./consent-colors";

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
