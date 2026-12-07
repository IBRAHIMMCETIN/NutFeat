import { describe, expect, it } from "vitest";
import {
  CONSENT_POLICY_VERSION,
  CreateProgressPhotoInputSchema,
  GrantConsentInputSchema,
  KvkkConsentInputSchema,
  ProgressPhotoUploadInputSchema,
  WithdrawConsentInputSchema,
  ageFromBirthDate,
  hasActiveConsent,
  hasHealthDataConsent,
  isOnboardingConsentComplete,
  keys,
  progressPhotoEligibility,
} from "../src/index.js";

const granted = (policyVersion = CONSENT_POLICY_VERSION) => ({
  status: "GRANTED" as const,
  policyVersion,
  at: "2026-12-07T10:00:00.000Z",
});

describe("yaş hesabı ve 18 yaş altı koruması", () => {
  it("doğum gününe göre tam yaşı hesaplar", () => {
    expect(ageFromBirthDate("2008-12-07", "2026-12-07")).toBe(18);
    expect(ageFromBirthDate("2008-12-08", "2026-12-07")).toBe(17);
    expect(ageFromBirthDate("2000-02-29", "2026-02-28")).toBe(25);
    expect(ageFromBirthDate("1990-01-01", "2026-12-07")).toBe(36);
  });

  it("18 yaş altını ve doğum tarihi olmayanı kilitler", () => {
    expect(progressPhotoEligibility("2010-05-01", "2026-12-07")).toEqual({
      allowed: false,
      reason: "UNDER_AGE",
      age: 16,
    });
    expect(progressPhotoEligibility(undefined, "2026-12-07")).toMatchObject({
      allowed: false,
      reason: "BIRTH_DATE_REQUIRED",
    });
    expect(progressPhotoEligibility("2008-12-07", "2026-12-07")).toEqual({ allowed: true, age: 18 });
  });
});

describe("rıza durumu", () => {
  it("geri çekilmiş veya eski sürüm rızayı geçersiz sayar", () => {
    expect(hasActiveConsent({ PROGRESS_PHOTOS_EXPLICIT: granted() }, "PROGRESS_PHOTOS_EXPLICIT")).toBe(true);
    expect(
      hasActiveConsent(
        { PROGRESS_PHOTOS_EXPLICIT: { ...granted(), status: "WITHDRAWN" } },
        "PROGRESS_PHOTOS_EXPLICIT",
      ),
    ).toBe(false);
    expect(hasActiveConsent({ KVKK_GENERAL: granted("0.9") }, "KVKK_GENERAL", CONSENT_POLICY_VERSION)).toBe(
      false,
    );
    expect(hasActiveConsent(undefined, "KVKK_GENERAL")).toBe(false);
  });

  it("sağlık verisi rızası: defter kaydı öncelikli, eski onay geriye dönük kabul", () => {
    expect(hasHealthDataConsent({ consents: { HEALTH_DATA_EXPLICIT: granted() } })).toBe(true);
    expect(
      hasHealthDataConsent({
        consents: { HEALTH_DATA_EXPLICIT: { ...granted(), status: "WITHDRAWN" } },
        kvkkAcceptedAt: "2026-01-01T00:00:00.000Z",
        kvkkExplicitConsentVersion: "1.0",
      }),
    ).toBe(false);
    expect(
      hasHealthDataConsent({ kvkkAcceptedAt: "2026-01-01T00:00:00.000Z", kvkkExplicitConsentVersion: "1.0" }),
    ).toBe(true);
    expect(hasHealthDataConsent({})).toBe(false);
    expect(hasHealthDataConsent(null)).toBe(false);
  });

  it("ilk kurulum için genel + sağlık rızası defterde verilmiş olmalı", () => {
    expect(
      isOnboardingConsentComplete({ consents: { KVKK_GENERAL: granted(), HEALTH_DATA_EXPLICIT: granted() } }),
    ).toBe(true);
    expect(isOnboardingConsentComplete({ consents: { KVKK_GENERAL: granted() } })).toBe(false);
    expect(
      isOnboardingConsentComplete({
        consents: { KVKK_GENERAL: granted("1.0-taslak"), HEALTH_DATA_EXPLICIT: granted("1.0-taslak") },
      }),
    ).toBe(true);
    expect(isOnboardingConsentComplete({ kvkkAcceptedAt: "2026-01-01T00:00:00.000Z" })).toBe(false);
  });
});

describe("rıza ve gelişim fotoğrafı şemaları", () => {
  it("rıza yalnızca bilerek işaretlenmiş (accepted: true) olarak kabul edilir", () => {
    expect(
      GrantConsentInputSchema.safeParse({
        type: "PROGRESS_PHOTOS_EXPLICIT",
        policyVersion: "v1.0",
        accepted: false,
      }).success,
    ).toBe(false);
    expect(
      GrantConsentInputSchema.safeParse({
        type: "PROGRESS_PHOTOS_EXPLICIT",
        policyVersion: "v1.0",
        accepted: true,
      }).success,
    ).toBe(true);
    // Diyetisyen taahhüdü danışan rıza ucundan verilemez.
    expect(
      GrantConsentInputSchema.safeParse({
        type: "DIETITIAN_PHOTO_CONFIDENTIALITY",
        policyVersion: "v1.0",
        accepted: true,
      }).success,
    ).toBe(false);
    expect(WithdrawConsentInputSchema.safeParse({ type: "HEALTH_DATA_EXPLICIT" }).success).toBe(false);
    expect(
      KvkkConsentInputSchema.safeParse({
        disclosureVersion: "v1.0",
        explicitConsentVersion: "v1.0",
        accepted: true,
        healthDataExplicit: false,
      }).success,
    ).toBe(false);
  });

  it("yükleme isteğinde MIME ve boyut sınırı uygulanır", () => {
    const base = { date: "2026-12-07", angle: "FRONT", mimeType: "image/jpeg", sizeBytes: 900_000 };
    expect(ProgressPhotoUploadInputSchema.safeParse(base).success).toBe(true);
    expect(ProgressPhotoUploadInputSchema.safeParse({ ...base, mimeType: "application/pdf" }).success).toBe(
      false,
    );
    expect(ProgressPhotoUploadInputSchema.safeParse({ ...base, sizeBytes: 50 * 1024 * 1024 }).success).toBe(
      false,
    );
    expect(ProgressPhotoUploadInputSchema.safeParse({ ...base, angle: "TOP" }).success).toBe(false);
    expect(
      CreateProgressPhotoInputSchema.safeParse({
        photoId: "p1",
        date: "2026-12-07",
        angle: "SIDE",
        imageKey: "k",
        mimeType: "image/jpeg",
        label: "Hafta 4",
      }).success,
    ).toBe(true);
  });

  it("fotoğraf ve onay anahtarları", () => {
    expect(keys.photoSk("2026-12-07", "BACK")).toBe("PHOTO#2026-12-07#BACK");
    expect(keys.consentSk("HEALTH_DATA_EXPLICIT", "2026-12-07T10:00:00.000Z", "c1")).toBe(
      "CONSENT#HEALTH_DATA_EXPLICIT#2026-12-07T10:00:00.000Z#c1",
    );
  });
});
