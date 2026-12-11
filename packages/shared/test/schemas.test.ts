import { describe, expect, it } from "vitest";
import {
  AuthContextSchema,
  ClinicLogoUploadInputSchema,
  CreateDietPlanInputSchema,
  IsoDateSchema,
  PresignUploadInputSchema,
  ReviewMealInputSchema,
  TimeOfDaySchema,
  UpdateClientTargetsInputSchema,
  keys,
  normalizeFoodName,
} from "../src/index.js";

const dailyTargets = { kcal: 1800, protein: 110, carbs: 180, fat: 60, waterMl: 2500 };

describe("ortak şemalar", () => {
  it("IsoDate takvimde olmayan tarihleri reddeder", () => {
    expect(IsoDateSchema.safeParse("2026-02-30").success).toBe(false);
    expect(IsoDateSchema.safeParse("2028-02-29").success).toBe(true);
    expect(IsoDateSchema.safeParse("2026-1-05").success).toBe(false);
  });

  it("TimeOfDay HH:mm (24 saat) doğrular", () => {
    expect(TimeOfDaySchema.safeParse("08:30").success).toBe(true);
    expect(TimeOfDaySchema.safeParse("24:00").success).toBe(false);
    expect(TimeOfDaySchema.safeParse("8:30").success).toBe(false);
  });
});

describe("CreateDietPlanInputSchema", () => {
  const base = {
    title: "Kasım Planı",
    startDate: "2026-12-01",
    dailyTargets,
    meals: [
      {
        type: "BREAKFAST",
        scheduledTime: "08:30",
        targetKcal: 450,
        items: [{ name: "Yumurta", grams: 100 }],
      },
      { type: "LUNCH", scheduledTime: "13:00", targetKcal: 600, items: [] },
    ],
  };

  it("geçerli planı kabul eder", () => {
    expect(CreateDietPlanInputSchema.safeParse(base).success).toBe(true);
  });

  it("aynı öğün tipinin tekrarını reddeder", () => {
    const dup = { ...base, meals: [base.meals[0], base.meals[0]] };
    expect(CreateDietPlanInputSchema.safeParse(dup).success).toBe(false);
  });

  it("başlangıçtan önceki bitiş tarihini reddeder", () => {
    expect(CreateDietPlanInputSchema.safeParse({ ...base, endDate: "2026-11-01" }).success).toBe(false);
  });
});

describe("PresignUploadInputSchema", () => {
  it("geçerli tahlil PDF'ini kabul eder", () => {
    expect(
      PresignUploadInputSchema.safeParse({
        kind: "LAB_RESULT",
        mimeType: "application/pdf",
        sizeBytes: 2_000_000,
      }).success,
    ).toBe(true);
  });
  it("öğün fotoğrafı için PDF'i reddeder", () => {
    expect(
      PresignUploadInputSchema.safeParse({ kind: "MEAL_PHOTO", mimeType: "application/pdf", sizeBytes: 1000 })
        .success,
    ).toBe(false);
  });
  it("whitelist dışı MIME tipini reddeder", () => {
    expect(
      PresignUploadInputSchema.safeParse({ kind: "MEAL_PHOTO", mimeType: "image/gif", sizeBytes: 1000 })
        .success,
    ).toBe(false);
  });
  it("boyut limitini aşan dosyayı reddeder", () => {
    expect(
      PresignUploadInputSchema.safeParse({
        kind: "LAB_RESULT",
        mimeType: "application/pdf",
        sizeBytes: 16 * 1024 * 1024,
      }).success,
    ).toBe(false);
  });
});

describe("ReviewMealInputSchema", () => {
  it("yorumsuz gövde Hızlı Onay'dır", () => {
    expect(ReviewMealInputSchema.parse({})).toEqual({});
  });
  it("yorumu kırpar, boş yorumu reddeder", () => {
    expect(ReviewMealInputSchema.parse({ comment: "  Harika!  " })).toEqual({ comment: "Harika!" });
    expect(ReviewMealInputSchema.safeParse({ comment: "   " }).success).toBe(false);
  });
});

describe("UpdateClientTargetsInputSchema", () => {
  it("boş güncellemeyi reddeder", () => {
    expect(UpdateClientTargetsInputSchema.safeParse({}).success).toBe(false);
    expect(UpdateClientTargetsInputSchema.safeParse({ waterMl: 3000 }).success).toBe(true);
  });
});

describe("AuthContextSchema", () => {
  it("CLIENT rolü clientId olmadan geçersizdir", () => {
    expect(AuthContextSchema.safeParse({ role: "CLIENT", sub: "abc", tenantId: "t1" }).success).toBe(false);
    expect(
      AuthContextSchema.safeParse({ role: "CLIENT", sub: "abc", tenantId: "t1", clientId: "c1" }).success,
    ).toBe(true);
  });
  it("DIETITIAN rolü tenantId olmadan geçersizdir", () => {
    expect(AuthContextSchema.safeParse({ role: "DIETITIAN", sub: "abc" }).success).toBe(false);
  });
});

describe("yardımcılar", () => {
  it("normalizeFoodName Türkçe karakterleri sadeleştirir", () => {
    expect(normalizeFoodName("  Izgara  Şiş Köfte ")).toBe("izgara sis kofte");
    expect(normalizeFoodName("İçli Köfte")).toBe("icli kofte");
    expect(normalizeFoodName("ÇĞÖŞÜ#ığ")).toBe("cgosu ig");
  });

  it("DynamoDB anahtarları spec formatındadır", () => {
    expect(keys.clientDay("c1", "2026-12-05")).toBe("CLIENT#c1#2026-12-05");
    expect(keys.mealSk("LUNCH", "m1")).toBe("MEAL#LUNCH#m1");
    expect(keys.gsi1.mealReview("t1", "PENDING_REVIEW")).toBe("TENANT#t1#REVIEW#PENDING_REVIEW");
    expect(keys.gsi1.tenantDate("t1", "2026-12-05")).toBe("TENANT#t1#DATE#2026-12-05");
  });
});

describe("ClinicLogoUploadInputSchema", () => {
  it("PNG/JPG/WebP/SVG logoyu 2 MB'a kadar kabul eder", () => {
    for (const mimeType of ["image/png", "image/jpeg", "image/webp", "image/svg+xml"]) {
      expect(ClinicLogoUploadInputSchema.safeParse({ mimeType, sizeBytes: 120_000 }).success).toBe(true);
    }
  });
  it("GIF/PDF ve 2 MB üzerini reddeder", () => {
    expect(ClinicLogoUploadInputSchema.safeParse({ mimeType: "image/gif", sizeBytes: 1000 }).success).toBe(
      false,
    );
    expect(
      ClinicLogoUploadInputSchema.safeParse({ mimeType: "application/pdf", sizeBytes: 1000 }).success,
    ).toBe(false);
    expect(
      ClinicLogoUploadInputSchema.safeParse({ mimeType: "image/png", sizeBytes: 2 * 1024 * 1024 + 1 })
        .success,
    ).toBe(false);
  });
  it("CLINIC_LOGO genel yükleme şemasında da SVG'yi kabul eder, PDF'i reddeder", () => {
    expect(
      PresignUploadInputSchema.safeParse({ kind: "CLINIC_LOGO", mimeType: "image/svg+xml", sizeBytes: 5000 })
        .success,
    ).toBe(true);
    expect(
      PresignUploadInputSchema.safeParse({
        kind: "CLINIC_LOGO",
        mimeType: "application/pdf",
        sizeBytes: 5000,
      }).success,
    ).toBe(false);
  });
});
