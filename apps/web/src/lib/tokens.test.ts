import { readFileSync } from "node:fs";
import { colors } from "@nutfeat/shared/tokens";
import { describe, expect, it } from "vitest";

describe("Tailwind @theme renkleri", () => {
  const css = readFileSync(new URL("../index.css", import.meta.url), "utf8").toLowerCase();
  it.each(Object.entries(colors))("%s paylaşılan tokenla aynıdır", (name, hex) => {
    expect(css).toContain(`--color-${name}: ${hex.toLowerCase()};`);
  });
});
