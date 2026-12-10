import type { DietPlan } from "@nutfeat/shared";
import { describe, expect, it } from "vitest";
import {
  composeLabComment,
  planDraftFrom,
  planDraftToInput,
  plannedKcalTotal,
  removeFromQueue,
  reviewBody,
  splitLabComment,
  targetsFormToInput,
  targetsToForm,
} from "./clinic-review";

const targets = { kcal: 1800, protein: 110, carbs: 190, fat: 60, waterMl: 2500, steps: 8000 };

describe("tahlil değerlendirmesi (referans notu + klinik değerlendirme)", () => {
  it("iki alanı birleştirir ve geri ayırır", () => {
    const c = composeLabComment("Ferritin 12 (ref. 15–150)", "Demir takviyesi, 3 ay sonra kontrol");
    expect(c).toContain("Referans notu: Ferritin 12");
    expect(splitLabComment(c)).toEqual({
      reference: "Ferritin 12 (ref. 15–150)",
      evaluation: "Demir takviyesi, 3 ay sonra kontrol",
    });
  });
  it("tek alan ve boş durumlar", () => {
    expect(composeLabComment("  ", "  ")).toBeUndefined();
    expect(composeLabComment("", "Normal")).toBe("Normal");
    expect(splitLabComment(composeLabComment("B12 sınırda", ""))).toEqual({
      reference: "B12 sınırda",
      evaluation: "",
    });
    expect(splitLabComment("Eski düz yorum")).toEqual({ reference: "", evaluation: "Eski düz yorum" });
    expect(splitLabComment(null)).toEqual({ reference: "", evaluation: "" });
  });
});

describe("günlük hedef formu", () => {
  it("yalnızca değişen alanları gönderir, ondalık virgülü kabul eder", () => {
    const form = { ...targetsToForm(targets), kcal: "1650", protein: "105,5", waterMl: "3000" };
    expect(targetsFormToInput(form, targets)).toEqual({
      input: { kcal: 1650, protein: 105.5, waterMl: 3000 },
    });
  });
  it("değişiklik yoksa veya değer geçersizse hata döner", () => {
    expect(targetsFormToInput(targetsToForm(targets), targets)).toEqual({ error: "Değişiklik yok" });
    expect(targetsFormToInput({ ...targetsToForm(targets), steps: "abc" }, targets)).toEqual({
      error: "Adım için geçerli bir sayı girin",
    });
  });
});

const plan: DietPlan = {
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
      targetKcal: 450,
      items: [{ foodId: "f1", name: "Yulaf (Çiğ)", grams: 40 }],
    },
    { type: "DINNER", scheduledTime: "19:00", targetKcal: 600, items: [], note: "Salata ile" },
  ],
  createdAt: "2026-12-01T08:00:00.000Z",
  updatedAt: "2026-12-01T08:00:00.000Z",
} as DietPlan;

describe("mobil plan editörü taslağı", () => {
  it("aktif plandan taslak üretir; plandaki öğünler açık, diğerleri kapalı", () => {
    const d = planDraftFrom(plan, targets, "2026-12-10", "Ayşe Yılmaz");
    expect(d.title).toBe("Kış Planı");
    expect(d.startDate).toBe("2026-12-10");
    expect(d.meals.filter((m) => m.enabled).map((m) => m.type)).toEqual(["BREAKFAST", "DINNER"]);
    expect(plannedKcalTotal(d)).toBe(1050);
  });
  it("plan yoksa hedef kaloriye göre 5 öğünlü varsayılan dağılım", () => {
    const d = planDraftFrom(null, targets, "2026-12-10", "Ayşe Yılmaz");
    expect(d.title).toBe("Ayşe · Beslenme Planı");
    expect(d.meals.filter((m) => m.enabled)).toHaveLength(5);
    expect(plannedKcalTotal(d)).toBe(1800);
  });
  it("taslağı paylaşılan Zod şemasıyla doğrulanmış API girdisine çevirir", () => {
    const d = planDraftFrom(plan, targets, "2026-12-10", "Ayşe");
    const r = planDraftToInput(d, targets);
    expect("input" in r).toBe(true);
    if (!("input" in r)) return;
    expect(r.input.dailyTargets).toMatchObject({ kcal: 1800, waterMl: 2500, steps: 8000 });
    expect(r.input.meals).toEqual([
      {
        type: "BREAKFAST",
        scheduledTime: "08:30",
        targetKcal: 450,
        items: [{ foodId: "f1", name: "Yulaf (Çiğ)", grams: 40 }],
      },
      { type: "DINNER", scheduledTime: "19:00", targetKcal: 600, items: [], note: "Salata ile" },
    ]);
  });
  it("hatalı saat, boş öğün ve geçersiz gram hata verir", () => {
    const d = planDraftFrom(plan, targets, "2026-12-10", "Ayşe");
    expect(
      "error" in planDraftToInput({ ...d, meals: d.meals.map((m) => ({ ...m, enabled: false })) }, targets),
    ).toBe(true);
    const badTime = {
      ...d,
      meals: d.meals.map((m) => (m.type === "BREAKFAST" ? { ...m, scheduledTime: "25:00" } : m)),
    };
    expect(planDraftToInput(badTime, targets)).toMatchObject({ error: expect.stringContaining("HH:mm") });
    const badGrams = {
      ...d,
      meals: d.meals.map((m) =>
        m.type === "BREAKFAST" ? { ...m, items: [{ ...m.items[0]!, grams: "x" }] } : m,
      ),
    };
    expect(planDraftToInput(badGrams, targets)).toEqual({
      error: "Yulaf (Çiğ) miktarı için geçerli bir sayı girin",
    });
  });
});

describe("öğün inceleme", () => {
  const meal = { clientId: "c1", date: "2026-12-10" };
  it("Hızlı Onayla yorumsuz, Yorumla ve Onayla yorumlu, Plana Uygun Değil NEEDS_REVISION", () => {
    expect(reviewBody("approve", meal, "not")).toEqual({ ...meal, outcome: "APPROVED" });
    expect(reviewBody("comment", meal, " Harika ")).toEqual({
      ...meal,
      outcome: "APPROVED",
      comment: "Harika",
    });
    expect(reviewBody("flag", meal, "Porsiyon büyük")).toEqual({
      ...meal,
      outcome: "NEEDS_REVISION",
      comment: "Porsiyon büyük",
    });
  });
  it("incelenen öğün bekleyen kuyruğundan anında düşer", () => {
    const data = {
      pages: [{ items: [{ mealId: "a" }, { mealId: "b" }], nextCursor: null }],
      pageParams: [null],
    };
    expect(removeFromQueue(data, "a")!.pages[0]!.items).toEqual([{ mealId: "b" }]);
    expect(removeFromQueue(undefined, "a")).toBeUndefined();
  });
});
