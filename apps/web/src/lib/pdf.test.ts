import { buildWeeklyShoppingList, type DietPlan } from "@nutfeat/shared";
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { NUTFEAT_MARK_PNG_DATA_URL } from "./brand-logo";
import {
  PDF_CLINIC_LOGO_FIT,
  PDF_CLINIC_LOGO_IMAGE,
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

  type Doc = ReturnType<typeof dietPlanDocDefinition>;
  type Col = Record<string, unknown>;
  const headerColumns = (doc: Doc) =>
    (doc.header() as unknown as { stack: [{ columns: Col[] }] }).stack[0].columns;
  const footerOf = (doc: Doc) => doc.footer(1, 2) as unknown as { stack: [unknown, { columns: Col[] }] };
  const LOGO =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  const bothDocs = (b: typeof branding & { logoDataUrl?: string | null; contact?: string | null }) => {
    const list = buildWeeklyShoppingList(plan);
    return [
      dietPlanDocDefinition({ plan, clientName: "Ali", branding: b }),
      shoppingListDocDefinition({ list, clientName: "Ali", planTitle: plan.title, branding: b }),
    ] as Doc[];
  };

  it("logo varsa iki PDF'in antetinde diyetisyen logosu (oran korunarak, ≤60 pt) ve klinik bilgisi öne çıkar", () => {
    for (const doc of bothDocs({ ...branding, contact: "ayse@denge.com", logoDataUrl: LOGO })) {
      const cols = headerColumns(doc);
      expect(cols[0]).toMatchObject({ image: PDF_CLINIC_LOGO_IMAGE, fit: PDF_CLINIC_LOGO_FIT });
      expect(PDF_CLINIC_LOGO_FIT[1]).toBeGreaterThanOrEqual(56);
      expect(PDF_CLINIC_LOGO_FIT[1]).toBeLessThanOrEqual(64);
      const head = JSON.stringify(cols);
      expect(head).toContain("Denge Klinik");
      expect(head).toContain("Dyt. Ayşe Yılmaz · Uzman Diyetisyen");
      expect(head).toContain("ayse@denge.com");
      // NutFeat üst başlıkta diyetisyenle rekabet etmez.
      expect(head).not.toContain("NutFeat");
      expect(head).not.toContain(PDF_LOGO_IMAGE);
      expect((doc as unknown as { images: Record<string, string> }).images[PDF_CLINIC_LOGO_IMAGE]).toBe(LOGO);
      const withMark = withBrandImages(doc, NUTFEAT_MARK_PNG_DATA_URL) as unknown as {
        images: Record<string, string>;
      };
      expect(withMark.images[PDF_CLINIC_LOGO_IMAGE]).toBe(LOGO);
      expect(withMark.images[PDF_LOGO_IMAGE]).toMatch(/^data:image\/png;base64,iVBORw0KGgo/);
    }
  });

  it("logo yoksa kırık görsel yerine yalnızca ad/unvan tipografisi basılır", () => {
    for (const b of [
      { ...branding },
      { ...branding, logoDataUrl: null },
      { ...branding, logoDataUrl: "https://x/y.png" },
    ]) {
      for (const doc of bothDocs(b)) {
        const cols = headerColumns(doc);
        expect(cols.some((c) => "image" in c)).toBe(false);
        expect("images" in doc).toBe(false);
        expect(JSON.stringify(cols)).toContain("Denge Klinik");
        expect(JSON.stringify(cols)).toContain("Dyt. Ayşe Yılmaz · Uzman Diyetisyen");
      }
    }
  });

  it("footer'da küçük ve soluk 'Powered by NutFeat' imzası yer alır", () => {
    for (const doc of bothDocs({ ...branding, logoDataUrl: LOGO })) {
      const [mark, label, page] = footerOf(doc).stack[1].columns;
      expect(mark).toMatchObject({ image: PDF_LOGO_IMAGE });
      const [w, h] = (mark as { fit: [number, number] }).fit;
      expect(Math.max(w, h)).toBeGreaterThanOrEqual(16);
      expect(Math.max(w, h)).toBeLessThanOrEqual(20);
      expect((mark as { opacity: number }).opacity).toBeLessThan(1);
      expect(label).toMatchObject({ text: "Powered by NutFeat" });
      expect((label as { fontSize: number }).fontSize).toBeLessThanOrEqual(8);
      expect(page).toMatchObject({ text: "1 / 2" });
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
