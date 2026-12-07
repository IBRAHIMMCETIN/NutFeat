import { describe, expect, it } from "vitest";
import { gateRedirect, sessionUserFromClaims } from "./role";

describe("sessionUserFromClaims", () => {
  it("CLIENT claim'lerinden danışan oturumu kurar", () => {
    expect(
      sessionUserFromClaims({
        email: "a@b.com",
        name: "Ayşe",
        "custom:role": "CLIENT",
        "custom:tenantId": "t1",
        "custom:clientId": "c1",
      }),
    ).toEqual({ role: "CLIENT", email: "a@b.com", name: "Ayşe", tenantId: "t1", clientId: "c1" });
  });

  it("DIETITIAN claim'lerinden clientId'siz diyetisyen oturumu kurar", () => {
    expect(
      sessionUserFromClaims({ email: "d@b.com", "custom:role": "DIETITIAN", "custom:tenantId": "t1" }),
    ).toMatchObject({ role: "DIETITIAN", tenantId: "t1", clientId: "" });
  });

  it("PLATFORM_ADMIN, eksik tenantId veya clientId'siz danışan reddedilir", () => {
    expect(sessionUserFromClaims({ "custom:role": "PLATFORM_ADMIN", "custom:tenantId": "t1" })).toBeNull();
    expect(sessionUserFromClaims({ "custom:role": "DIETITIAN" })).toBeNull();
    expect(sessionUserFromClaims({ "custom:role": "CLIENT", "custom:tenantId": "t1" })).toBeNull();
  });
});

describe("gateRedirect", () => {
  const done = { kvkkConsentRequired: false, dietaryOnboardingRequired: false };

  it("yüklenirken yönlendirmez; oturum yoksa girişe gönderir", () => {
    expect(gateRedirect({ status: "loading", first: undefined })).toBeNull();
    expect(gateRedirect({ status: "signedOut", first: "(tabs)" })).toBe("/login");
    expect(gateRedirect({ status: "signedOut", first: "login" })).toBeNull();
  });

  it("diyetisyen danışan ana ekranı yerine doğrudan Klinik Modu'na gider", () => {
    expect(gateRedirect({ status: "signedIn", role: "DIETITIAN", first: "login" })).toBe("/clinic");
    expect(gateRedirect({ status: "signedIn", role: "DIETITIAN", first: "(tabs)", me: done })).toBe(
      "/clinic",
    );
    // Danışan onboarding'i (KVKK / beslenme tercihleri) diyetisyene uygulanmaz.
    expect(
      gateRedirect({
        status: "signedIn",
        role: "DIETITIAN",
        first: "kvkk",
        me: { kvkkConsentRequired: true },
      }),
    ).toBe("/clinic");
    expect(gateRedirect({ status: "signedIn", role: "DIETITIAN", first: "clinic" })).toBeNull();
    expect(gateRedirect({ status: "signedIn", role: "DIETITIAN", first: "legal" })).toBeNull();
  });

  it("danışan Klinik Modu'na giremez", () => {
    expect(gateRedirect({ status: "signedIn", role: "CLIENT", first: "clinic", me: done })).toBe("/");
    expect(gateRedirect({ status: "signedIn", role: "CLIENT", first: "clinic" })).toBe("/");
  });

  it("danışan akışı: KVKK → beslenme tercihleri → sekmeler", () => {
    const client = { status: "signedIn" as const, role: "CLIENT" as const };
    expect(gateRedirect({ ...client, first: "login" })).toBeNull(); // /api/me bekleniyor
    expect(gateRedirect({ ...client, first: "(tabs)", me: { kvkkConsentRequired: true } })).toBe("/kvkk");
    expect(gateRedirect({ ...client, first: "legal", me: { kvkkConsentRequired: true } })).toBeNull();
    expect(gateRedirect({ ...client, first: "(tabs)", me: { dietaryOnboardingRequired: true } })).toBe(
      "/dietary-setup",
    );
    expect(gateRedirect({ ...client, first: "login", me: done })).toBe("/");
    expect(gateRedirect({ ...client, first: "(tabs)", me: done })).toBeNull();
  });
});
