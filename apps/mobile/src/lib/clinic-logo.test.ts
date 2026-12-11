import { describe, expect, it } from "vitest";
import { isSvgLogoUrl, logoMimeOf, validateLogo } from "./clinic-logo";

describe("klinik logosu (mobil)", () => {
  it("MIME tipi yoksa uzantıdan çıkarılır", () => {
    expect(logoMimeOf("image/PNG")).toBe("image/png");
    expect(logoMimeOf(undefined, "logo.SVG")).toBe("image/svg+xml");
    expect(logoMimeOf(null, "logo.gif")).toBeNull();
  });

  it("tip ve 2 MB sınırını doğrular", () => {
    expect(validateLogo("image/png", 80_000)).toEqual({ ok: true, mimeType: "image/png" });
    expect(validateLogo("image/svg+xml", 4_000)).toEqual({ ok: true, mimeType: "image/svg+xml" });
    expect(validateLogo("image/gif", 10)).toEqual({
      ok: false,
      error: "Logo PNG, JPG, WebP veya SVG olmalıdır.",
    });
    expect(validateLogo(null, 10)).toMatchObject({ ok: false });
    expect(validateLogo("image/png", 3 * 1024 * 1024)).toEqual({
      ok: false,
      error: "Logo en fazla 2 MB olabilir.",
    });
  });

  it("SVG logo URL'ini sorgu dizesinden bağımsız tanır", () => {
    expect(isSvgLogoUrl("https://b.s3/tenants/t/profile/logo/a.svg?X-Amz-Signature=1")).toBe(true);
    expect(isSvgLogoUrl("https://b.s3/tenants/t/profile/logo/a.png?x=.svg")).toBe(false);
    expect(isSvgLogoUrl(null)).toBe(false);
  });
});
