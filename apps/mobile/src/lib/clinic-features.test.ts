import type { BodyMeasurement, ClientProfile, DietPlan } from "@nutfeat/shared";
import { describe, expect, it } from "vitest";
import {
  hydratePlanDraft,
  planDayMacros,
  planDraftFrom,
  planDraftToInput,
  planItemGrams,
  planMealMacros,
  unhydratedFoodIds,
  type PlanDraftFood,
} from "./clinic-review";
import { queryKeysForLink } from "./live-sync";
import {
  basicFormToInput,
  emptyMeasurementForm,
  measurementPatch,
  measurementToForm,
  metricSeries,
  progressSummary,
  tanitaFormToInput,
} from "./measurement-form";
import { PLAN_TEMPLATES, applyTemplate, copyPlanIntoDraft, splitKcal } from "./plan-templates";
import { profileFormToInput, profileToForm } from "./profile-form";

const targets = { kcal: 1800, protein: 110, carbs: 180, fat: 60, waterMl: 2500, steps: 8000 };

const profile = {
  clientId: "c1",
  tenantId: "t1",
  fullName: "Ayşe Yılmaz",
  email: "a@example.com",
  heightCm: 165,
  gender: "FEMALE",
  targets,
} as ClientProfile;

describe("profil düzenleme formu", () => {
  it("yalnızca değişen alanları gönderir; su/adım hedefleri ve boşaltılan alan null", () => {
    const form = {
      ...profileToForm({ ...profile, phone: "0532 000 00 00" }),
      fullName: "  Ayşe   Yılmaz Demir ",
      phone: "",
      targetWeightKg: "62,5",
      medicalNotes: "Hipotiroidi",
      dailyWaterMl: "3000",
    };
    expect(profileFormToInput(form, { ...profile, phone: "0532 000 00 00" })).toEqual({
      input: {
        fullName: "Ayşe Yılmaz Demir",
        phone: null,
        targetWeightKg: 62.5,
        medicalNotes: "Hipotiroidi",
        dailyWaterMl: 3000,
      },
    });
  });

  it("doğrulama: değişiklik yok, kısa ad, aralık dışı kilo, hatalı tarih", () => {
    const base = profileToForm(profile);
    expect(profileFormToInput(base, profile)).toEqual({ error: "Kaydedilecek bir değişiklik yok." });
    expect(profileFormToInput({ ...base, fullName: "A" }, profile)).toHaveProperty("error");
    expect(profileFormToInput({ ...base, targetWeightKg: "5" }, profile)).toEqual({
      error: "Hedef kilo 20–400 aralığında olmalı.",
    });
    expect(profileFormToInput({ ...base, birthDate: "31.02.1990" }, profile)).toHaveProperty("error");
    expect(profileFormToInput({ ...base, dailySteps: "" }, profile)).toHaveProperty("error");
  });
});

const foods: PlanDraftFood[] = [
  {
    foodId: "f1",
    name: "Yulaf",
    displayLabel: "Yulaf (Çiğ)",
    per100g: { kcal: 380, protein: 13, carbs: 60, fat: 7 },
    weightState: "RAW",
    requiresCooking: true,
  },
  {
    foodId: "egg",
    name: "Yumurta",
    displayLabel: "Yumurta (Çiğ)",
    per100g: { kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5 },
    weightState: "RAW",
    requiresCooking: true,
    unit: "Adet",
    portions: [
      { key: "M", label: "Orta", short: "M", grams: 50 },
      { key: "L", label: "Büyük", short: "L", grams: 60 },
    ],
  } as PlanDraftFood,
];

const plan = {
  planId: "p1",
  clientId: "c1",
  tenantId: "t1",
  title: "Kış Planı",
  startDate: "2026-12-01",
  status: "ACTIVE",
  dailyTargets: targets,
  meals: [
    {
      type: "BREAKFAST",
      scheduledTime: "08:30",
      targetKcal: 400,
      items: [
        { foodId: "f1", name: "Yulaf (Çiğ)", grams: 40 },
        { foodId: "egg", name: "2 Adet Yumurta (L)", grams: 120, portion: { key: "L", count: 2 } },
        { name: "Bitki çayı", grams: 200, note: "şekersiz" },
      ],
    },
    { type: "DINNER", scheduledTime: "19:00", targetKcal: 600, items: [] },
  ],
  createdAt: "2026-12-01T08:00:00.000Z",
  updatedAt: "2026-12-01T08:00:00.000Z",
} as DietPlan;

describe("diyet yazım editörü: canlı makro, porsiyon, serbest madde", () => {
  it("katalog besinleri bağlanınca öğün ve günlük toplam canlı hesaplanır", () => {
    const d0 = planDraftFrom(plan, targets, "2026-12-10", "Ayşe");
    expect(unhydratedFoodIds(d0)).toEqual(["f1", "egg"]);
    const d = hydratePlanDraft(d0, foods);
    expect(unhydratedFoodIds(d)).toEqual([]);
    const breakfast = d.meals.find((m) => m.type === "BREAKFAST")!;
    expect(planItemGrams(breakfast.items[1]!)).toBe(120); // 2 × L (60 g)
    // Yulaf 40 g: 152 kcal; yumurta 120 g: 172 kcal; serbest madde dahil edilmez.
    expect(planMealMacros(breakfast)).toMatchObject({ kcal: 324, protein: 20.3 });
    expect(planDayMacros(d).kcal).toBe(324);
  });

  it("porsiyon ve kalem notu API gövdesine taşınır; boş serbest madde miktarı hata verir", () => {
    const d = hydratePlanDraft(planDraftFrom(plan, targets, "2026-12-10", "Ayşe"), foods);
    const r = planDraftToInput(d, targets);
    if ("error" in r) throw new Error(r.error);
    const items = r.input.meals[0]!.items;
    expect(items[1]).toMatchObject({ foodId: "egg", grams: 120, portion: { key: "L", count: 2 } });
    expect(items[2]).toEqual({ name: "Bitki çayı", grams: 200, note: "şekersiz" });

    const broken = {
      ...d,
      meals: d.meals.map((m) =>
        m.type === "DINNER" ? { ...m, items: [{ key: "x", name: "Ev yapımı çorba", grams: "" }] } : m,
      ),
    };
    expect(planDraftToInput(broken, targets)).toHaveProperty("error");
  });

  it("şablon: öğün yapısı ve kaloriler günlük hedefe dağıtılır (toplam birebir)", () => {
    expect(splitKcal(1801, [0.25, 0.1, 0.3, 0.1, 0.25]).reduce((a, b) => a + b, 0)).toBe(1801);
    const d = applyTemplate(planDraftFrom(null, targets, "2026-12-10", "Ayşe"), PLAN_TEMPLATES[3]!);
    const enabled = d.meals.filter((m) => m.enabled);
    expect(enabled.map((m) => m.type)).toEqual(["LUNCH", "SNACK_2", "DINNER"]);
    expect(enabled.map((m) => Number(m.targetKcal))).toEqual([720, 270, 810]);
    expect(enabled[0]!.scheduledTime).toBe("12:00");
  });

  it("başka plandan çoğaltma: besinler kopyalanır, kaloriler bu danışanın hedefine ölçeklenir", () => {
    const fresh = planDraftFrom(null, { ...targets, kcal: 2000 }, "2026-12-10", "Mehmet Kaya");
    const d = copyPlanIntoDraft(fresh, plan);
    expect(d.title).toBe("Mehmet · Beslenme Planı");
    const on = d.meals.filter((m) => m.enabled);
    expect(on.map((m) => m.type)).toEqual(["BREAKFAST", "DINNER"]);
    expect(on.map((m) => Number(m.targetKcal))).toEqual([800, 1200]);
    expect(on[0]!.items.map((i) => i.name)).toEqual(["Yulaf (Çiğ)", "2 Adet Yumurta (L)", "Bitki çayı"]);
    expect(on[0]!.items[1]!.portion).toEqual({ key: "L", count: 2 });
  });
});

const m = (over: Partial<BodyMeasurement>): BodyMeasurement => ({
  measurementId: "m1",
  clientId: "c1",
  tenantId: "t1",
  source: "TANITA",
  measuredAt: "2026-11-01",
  weightKg: 80,
  bodyFatPct: 30,
  muscleMassKg: 30,
  createdAt: "2026-11-01T08:00:00.000Z",
  ...over,
});

describe("ölçüm & Tanita formu", () => {
  it("Tanita: zorunlu alanlar, tam sayı alanlar ve segmental analiz", () => {
    const s = emptyMeasurementForm("2026-12-10");
    expect(tanitaFormToInput({ ...s, values: { weightKg: "80" } })).toEqual({
      error: "Kilo, yağ oranı ve kas kütlesi zorunludur.",
    });
    const r = tanitaFormToInput({
      ...s,
      values: {
        weightKg: "80,4",
        bodyFatPct: "29,5",
        muscleMassKg: "31",
        bmrKcal: "1544,6",
        boneMassKg: "3,1",
      },
      segmental: { trunk: { fatPct: "28", muscleKg: "" } },
      note: " Kontrol ",
    });
    expect(r).toEqual({
      input: {
        measuredAt: "2026-12-10",
        weightKg: 80.4,
        bodyFatPct: 29.5,
        muscleMassKg: 31,
        bmrKcal: 1545,
        boneMassKg: 3.1,
        segmental: { trunk: { fatPct: 28 } },
        dietitianNote: "Kontrol",
      },
    });
    expect(
      tanitaFormToInput({ ...s, values: { weightKg: "80", bodyFatPct: "95", muscleMassKg: "30" } }),
    ).toEqual({
      error: "Vücut yağ oranı (%): değer aralık dışı.",
    });
  });

  it("kilo & çevre: notu role göre yazar", () => {
    const s = {
      ...emptyMeasurementForm("2026-12-10"),
      values: { weightKg: "79", chestCm: "100" },
      note: "x",
    };
    expect(basicFormToInput(s, "dietitian")).toEqual({
      input: { measuredAt: "2026-12-10", weightKg: 79, chestCm: 100, dietitianNote: "x" },
    });
    expect(basicFormToInput(s, "client")).toMatchObject({ input: { clientNote: "x" } });
    expect(basicFormToInput({ ...s, values: {} }, "client")).toEqual({ error: "Kilo zorunludur." });
  });

  it("düzenleme: yalnızca değişenler, boşaltılan alan null, tarih taşıma, Tanita zorunluları korunur", () => {
    const orig = m({ waistCm: 90, dietitianNote: "ilk" });
    const form = measurementToForm(orig, "dietitian");
    expect(
      measurementPatch(
        orig,
        { ...form, date: "03.11.2026", values: { ...form.values, waistCm: "", weightKg: "79,6" } },
        "dietitian",
      ),
    ).toEqual({ input: { measuredAt: "2026-11-03", weightKg: 79.6, waistCm: null } });
    expect(
      measurementPatch(orig, { ...form, values: { ...form.values, bodyFatPct: "" } }, "dietitian"),
    ).toEqual({
      error: "Vücut yağ oranı (%) boş bırakılamaz.",
    });
    expect(measurementPatch(orig, form, "dietitian")).toEqual({ error: "Kaydedilecek bir değişiklik yok." });
  });

  it("değişim özeti ve BKİ serisi", () => {
    const items = [
      m({ measurementId: "a", measuredAt: "2026-10-01", weightKg: 84 }),
      m({ measurementId: "b", measuredAt: "2026-11-01", weightKg: 81.5 }),
      m({ measurementId: "c", measuredAt: "2026-12-01", weightKg: 80.2, source: "SELF" }),
    ];
    expect(progressSummary(items, { heightCm: 170, targetWeightKg: 72 })).toEqual({
      latestWeightKg: 80.2,
      bmi: 27.8,
      startWeightKg: 84,
      sinceStartKg: -3.8,
      sinceLastKg: -1.3,
      toTargetKg: 8.2,
    });
    expect(progressSummary(items, { startWeightKg: 86 }).sinceStartKg).toBe(-5.8);
    expect(metricSeries(items, "bmi", 170).map((p) => p.value)).toEqual([29.1, 28.2, 27.8]);
    expect(metricSeries(items, "bmi", undefined)).toEqual([]);
  });
});

describe("anlık senkron", () => {
  it("bildirim bağlantısına göre tazelenecek sorgular", () => {
    expect(queryKeysForLink("/meals", "c1")).toContainEqual(["activePlan", "c1"]);
    expect(queryKeysForLink("/measurements", "c1")).toContainEqual(["measurements", "c1"]);
    expect(queryKeysForLink(undefined, "c1")).toEqual([]);
  });
});
