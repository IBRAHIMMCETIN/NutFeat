import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const root = new URL("../../", import.meta.url);
const app = require("../../app.json") as {
  expo: {
    icon: string;
    android: { adaptiveIcon: { foregroundImage: string; backgroundColor: string } };
    web: { favicon: string };
    plugins: unknown[];
  };
};

describe("marka varlıkları", () => {
  it("app.json'daki tüm ikon/splash yolları mevcut ve zemin #FAF4EC", () => {
    // SDK 58: kök "splash" alanı kaldırıldı; splash yalnızca expo-splash-screen eklentisiyle tanımlanır.
    expect((app.expo as Record<string, unknown>).splash).toBeUndefined();
    const { expo } = app;
    const splashPlugin = expo.plugins.find((p) => Array.isArray(p) && p[0] === "expo-splash-screen") as [
      string,
      { image: string; backgroundColor: string },
    ];
    const paths = [
      expo.icon,
      expo.android.adaptiveIcon.foregroundImage,
      expo.web.favicon,
      splashPlugin[1].image,
      "./assets/brand/logo-full.png",
      "./assets/brand/logo-mark.png",
    ];
    for (const p of paths) expect(existsSync(new URL(p, root)), p).toBe(true);
    expect(expo.android.adaptiveIcon.backgroundColor).toBe("#FAF4EC");
    expect(splashPlugin[1].backgroundColor).toBe("#FAF4EC");
  });
});
