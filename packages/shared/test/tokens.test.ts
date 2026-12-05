import { describe, expect, it } from "vitest";
import { colors, fontFamilies, tailwindColors } from "../src/tokens/index.js";

describe("Soft & Luxury tokenları", () => {
  it("spec'teki renk değerleriyle birebir aynıdır", () => {
    expect(colors).toEqual({
      "bg-canvas": "#FDFBF7",
      "bg-surface": "#FAF6F0",
      "bg-elevated": "#F4EDE2",
      "accent-gold": "#C5A87C",
      "accent-gold-dark": "#9C7A47",
      "text-primary": "#2B241E",
      "text-secondary": "#6B6056",
      "border-soft": "#EAE0D2",
      "status-success": "#7A9178",
      "status-warning": "#C99A5B",
      "status-danger": "#B86B63",
    });
  });
  it("tailwind haritası aynı değerleri kullanır", () => {
    expect(tailwindColors.accent["gold-dark"]).toBe(colors["accent-gold-dark"]);
    expect(fontFamilies.heading[0]).toBe("Playfair Display");
  });
});
