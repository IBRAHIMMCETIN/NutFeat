import { colors } from "@nutfeat/shared/tokens";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const tw = require("../../tailwind.config.js") as {
  theme: { extend: { colors: Record<string, Record<string, string>> } };
};

describe("NativeWind renkleri", () => {
  it.each(Object.entries(colors))("%s paylaşılan tokenla aynıdır", (name, hex) => {
    const [group, ...rest] = name.split("-");
    expect(tw.theme.extend.colors[group!]?.[rest.join("-")]).toBe(hex);
  });
});
