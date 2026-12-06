import { buildWeeklyShoppingList, type DietPlan } from "@nutfeat/shared";
import { describe, expect, it } from "vitest";
import { dietPlanDocDefinition, fileSlug, plannedItemAmount, shoppingListDocDefinition } from "./pdf";

const plan: DietPlan = {
  planId: "p1",
  clientId: "c1",
  tenantId: "t1",
  title: "Kış Detoks",
  startDate: "2026-12-01",
  status: "ACTIVE",
  dailyTargets: { kcal: 1800, protein: 110, carbs: 180, fat: 60, waterMl: 2500 },
  meals: [
    {
      type: "BREAKFAST",
      scheduledTime: "08:00",
      targetKcal: 450,
      items: [
        {
          foodId: "egg",
          name: "2 Adet Yumurta (L)",
          grams: 100,
          portion: { key: "L", count: 2, short: "L", unit: "Adet", gramsPerUnit: 50 },
          note: "Alternatif: 60 g lor peyniri",
        },
        { name: "Süt", grams: 200, measure: "ml" },
      ],
      note: "Kahvaltıyı 09:00'dan geç yapmayın",
    },
  ],
  notes: "Günde 2,5 L su için.",
  createdAt: "2026-12-01T08:00:00.000Z",
  updatedAt: "2026-12-01T08:00:00.000Z",
};
const branding = {
  dietitianName: "Dyt. Ayşe Yılmaz",
  dietitianTitle: "Uzman Diyetisyen",
  clinicName: "Denge Klinik",
};

describe("PDF belge tanımları", () => {
  it("diyet listesi diyetisyen, danışan, hedef ve öğün bilgilerini içerir", () => {
    const doc = dietPlanDocDefinition({ plan, clientName: "Ali Demir", branding });
    const text = JSON.stringify(doc);
    for (const s of [
      "Kişisel Diyet Listesi",
      "Ali Demir",
      "Kış Detoks",
      "1.800 kcal",
      "08:00  ·  Kahvaltı",
      "Hedef 450 kcal",
      "Alternatif: 60 g lor peyniri",
      "Diyetisyen notu: Kahvaltıyı",
      "Günde 2,5 L su için.",
    ]) {
      expect(text).toContain(s);
    }
    const header = JSON.stringify((doc.header as () => unknown)());
    expect(header).toContain("Denge Klinik");
    expect(header).toContain("Dyt. Ayşe Yılmaz · Uzman Diyetisyen");
  });

  it("kalem miktarı porsiyon ve gram/ml gösterir", () => {
    expect(plannedItemAmount(plan.meals[0]!.items[0]!)).toBe("2 Adet (L) · 100 g");
    expect(plannedItemAmount(plan.meals[0]!.items[1]!)).toBe("200 ml");
  });

  it("alışveriş listesi PDF'i gruplar ve haftalık miktarı içerir", () => {
    const list = buildWeeklyShoppingList(plan, { categoryOf: (id) => (id === "egg" ? "EGG" : undefined) });
    const text = JSON.stringify(
      shoppingListDocDefinition({ list, clientName: "Ali", planTitle: plan.title, branding }),
    );
    expect(text).toContain("Yumurta");
    expect(text).toContain("14 Adet");
    expect(text).toContain("1,4 L");
  });

  it("dosya adını Türkçe karakterlerden arındırır", () => {
    expect(fileSlug("Şükrü Işık Çağlar")).toBe("sukru-isik-caglar");
  });
});
