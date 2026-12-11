import { describe, expect, it } from "vitest";
import { CLINIC_LOGO_ACCEPT, validateClinicLogoFile } from "./clinic-logo";

describe("klinik logosu dosya doğrulaması", () => {
  it("PNG/JPG/WebP/SVG kabul edilir", () => {
    for (const type of ["image/png", "image/jpeg", "image/webp", "image/svg+xml"]) {
      expect(validateClinicLogoFile({ type, size: 50_000 })).toEqual({ ok: true, mimeType: type });
    }
    expect(CLINIC_LOGO_ACCEPT).toContain("image/svg+xml");
  });

  it("desteklenmeyen tip, boş dosya ve 2 MB üzeri reddedilir", () => {
    expect(validateClinicLogoFile({ type: "image/gif", size: 10 })).toMatchObject({ ok: false });
    expect(validateClinicLogoFile({ type: "application/pdf", size: 10 })).toMatchObject({ ok: false });
    expect(validateClinicLogoFile({ type: "image/png", size: 0 })).toMatchObject({ ok: false });
    expect(validateClinicLogoFile({ type: "image/png", size: 2 * 1024 * 1024 + 1 })).toEqual({
      ok: false,
      error: "Logo en fazla 2 MB olabilir.",
    });
  });
});
