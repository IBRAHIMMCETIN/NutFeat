import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(`${root}${p}`, "utf8");
const pngSize = (p: string) => {
  const b = readFileSync(`${root}${p}`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

describe("PWA / Ana Ekrana Ekle", () => {
  const manifest = JSON.parse(read("public/manifest.webmanifest")) as {
    display: string;
    theme_color: string;
    background_color: string;
    start_url: string;
    icons: { src: string; sizes: string; purpose?: string }[];
  };

  it("manifest tam ekran açılır ve marka zemin rengini kullanır", () => {
    expect(manifest.display).toBe("standalone");
    expect(manifest.theme_color).toBe("#FAF4EC");
    expect(manifest.background_color).toBe("#FAF4EC");
    expect(manifest.start_url.startsWith("/")).toBe(true);
  });

  it("192/512 ve maskable ikonlar gerçek boyutlarıyla mevcut", () => {
    for (const icon of manifest.icons) {
      const [w, h] = pngSize(`public${icon.src}`);
      expect(`${w}x${h}`).toBe(icon.sizes);
    }
    expect(manifest.icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable")).toBe(true);
    expect(manifest.icons.some((i) => i.sizes === "192x192")).toBe(true);
  });

  it("index.html PWA ve iOS meta etiketlerini içerir", () => {
    const html = read("index.html");
    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
    expect(html).toContain('<meta name="apple-mobile-web-app-capable" content="yes" />');
    expect(html).toContain('<meta name="theme-color" content="#FAF4EC" />');
    expect(html).toContain("viewport-fit=cover");
    expect(html).toContain('rel="apple-touch-icon"');
  });
});
