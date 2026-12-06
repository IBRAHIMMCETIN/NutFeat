import { buildWeeklyShoppingList, type DietPlan } from "@nutfeat/shared";
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { NUTFEAT_MARK_PNG_DATA_URL } from "./brand-logo";
import {
  PDF_LOGO_IMAGE,
  dietPlanDocDefinition,
  fileSlug,
  plannedItemAmount,
  shoppingListDocDefinition,
  withBrandImages,
} from "./pdf";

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
    // Ad zaten "2 Adet" içeriyor: miktar sütununda tekrar yazılmaz, yalnızca net gramaj.
    expect(plannedItemAmount(plan.meals[0]!.items[0]!)).toBe("100 g");
    expect(
      plannedItemAmount({
        name: "Yumurta (L)",
        grams: 100,
        portion: { key: "L", count: 2, short: "L", unit: "Adet", gramsPerUnit: 50 },
      }),
    ).toBe("2 Adet (L) · 100 g");
    expect(plannedItemAmount({ name: "1 Adet Muz (Orta)", grams: 105 })).toBe("105 g");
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

  it("emojileri temizler, plan başlığında tam danışan adını kullanır ve adı tekrarlamaz", () => {
    const p: DietPlan = {
      ...plan,
      title: "Danışan — Beslenme Planı",
      notes: "Harika gidiyorsun 👏💪",
      meals: [{ ...plan.meals[0]!, note: "Bol su 💧 için", items: [{ name: "🍎 Elma", grams: 150 }] }],
    };
    const doc = dietPlanDocDefinition({ plan: p, clientName: "Danışan 1", branding });
    const text = JSON.stringify(doc.content);
    expect(text).toContain("Danışan 1 — Beslenme Planı");
    expect(text).toContain("Harika gidiyorsun");
    expect(text).toContain("Diyetisyen notu: Bol su için");
    expect(text).toContain('"Elma"');
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u);

    const list = buildWeeklyShoppingList(p);
    const shop = JSON.stringify(
      shoppingListDocDefinition({ list, clientName: "Danışan 1", planTitle: p.title, branding }).content,
    );
    expect(shop).toContain("Beslenme Planı  ·  7 günlük");
    expect(shop.match(/Danışan 1/g)).toHaveLength(1);
  });

  it("iki PDF'in sol üst antetine marka amblemini yerleştirir", () => {
    const list = buildWeeklyShoppingList(plan);
    for (const doc of [
      dietPlanDocDefinition({ plan, clientName: "Ali", branding }),
      shoppingListDocDefinition({ list, clientName: "Ali", planTitle: plan.title, branding }),
    ]) {
      const header = doc.header() as unknown as { stack: [{ columns: Record<string, unknown>[] }] };
      expect(header.stack[0].columns[0]).toMatchObject({ image: PDF_LOGO_IMAGE, width: 34 });
      const withLogo = withBrandImages(doc, NUTFEAT_MARK_PNG_DATA_URL) as unknown as {
        images: Record<string, string>;
      };
      expect(withLogo.images[PDF_LOGO_IMAGE]).toMatch(/^data:image\/png;base64,iVBORw0KGgo/);
    }
  });

  it("logo varlıkları public klasöründe mevcut", () => {
    const pub = new URL("../../public/", import.meta.url);
    for (const p of [
      "favicon.ico",
      "favicon-32.png",
      "apple-touch-icon.png",
      "og-image.png",
      "brand/logo-full.png",
      "brand/logo-horizontal.png",
      "brand/logo-mark.png",
    ]) {
      expect(existsSync(new URL(p, pub)), p).toBe(true);
    }
  });

  it("dosya adını Türkçe karakterlerden arındırır", () => {
    expect(fileSlug("Şükrü Işık Çağlar")).toBe("sukru-isik-caglar");
  });
});
