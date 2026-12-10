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

  it("splash: logo kırpılmadan ortalı (contain), Android 12+ yuvarlak maskeye göre ayrı dolgulu görsel", () => {
    const splash = app.expo.plugins.find((p) => Array.isArray(p) && p[0] === "expo-splash-screen") as [
      string,
      {
        resizeMode: string;
        backgroundColor: string;
        image: string;
        ios: { resizeMode: string; image: string; backgroundColor: string };
        android: { resizeMode: string; image: string; imageWidth: number; backgroundColor: string };
      },
    ];
    const cfg = splash[1];
    for (const c of [cfg, cfg.ios, cfg.android]) {
      expect(c.resizeMode).toBe("contain");
      expect(c.backgroundColor).toBe("#FAF4EC");
      expect(existsSync(new URL(c.image, root)), c.image).toBe(true);
    }
    // Android 12+ splash ikonu 288 dp tuvalde ~192 dp daireyle maskelenir: logo bu daireye sığacak
    // şekilde geniş saydam dolgulu ayrı bir görselden çizilir.
    expect(cfg.android.image).not.toBe(cfg.image);
    expect(cfg.android.imageWidth).toBe(288);
  });
});
