import { buildWeeklyShoppingList } from "@nutfeat/shared";
import { describe, expect, it } from "vitest";
import { shoppingListHtml } from "./shopping-html";

describe("shoppingListHtml", () => {
  it("grupları, miktarları içerir ve HTML'i kaçışlar", () => {
    const list = buildWeeklyShoppingList(
      { meals: [{ items: [{ foodId: "e", name: "Yumurta <L>", grams: 100 }] }] },
      { categoryOf: () => "EGG" },
    );
    const html = shoppingListHtml({
      list,
      clientName: "Ali & Veli",
      planTitle: "Kış",
      dietitian: { name: "Dyt. Ayşe" },
    });
    expect(html).toContain("Yumurta &lt;L&gt;");
    expect(html).toContain("Ali &amp; Veli");
    expect(html).toContain("700 g");
    expect(html).toContain("<h2>Yumurta</h2>");
    expect(html).toContain("Dyt. Ayşe");
  });

  const list = buildWeeklyShoppingList({ meals: [] });
  const LOGO = "data:image/png;base64,iVBORw0KGgoAAAA";

  it("logo varsa antette diyetisyen logosu ve klinik bilgisi öne çıkar, NutFeat yalnızca footer'da", () => {
    const html = shoppingListHtml({
      list,
      clientName: "Ali",
      planTitle: "Kış",
      dietitian: { name: "Dyt. Ayşe", title: "Uzm. Dyt.", clinicName: "Denge Klinik", logoDataUrl: LOGO },
    });
    const header = html.slice(html.indexOf("<header>"), html.indexOf("</header>"));
    expect(header).toContain(`<img class="clinic-logo" src="${LOGO}"`);
    expect(header).toContain("Denge Klinik");
    expect(header).toContain("Dyt. Ayşe · Uzm. Dyt.");
    expect(header).not.toContain("NutFeat");
    expect(html).toContain("max-height: 60px");
    expect(html).toMatch(
      /<footer><img class="mark" src="data:image\/png;base64,iVBORw0KGgo[^"]*" alt="" \/><span>Powered by NutFeat<\/span><\/footer>/,
    );
    expect(html).toMatch(/footer \.mark \{ height: 16px;[^}]*opacity: 0\.55/);
  });

  it("logo yoksa (veya uzak URL verilirse) kırık görsel yerine yalnızca ad/unvan basılır", () => {
    for (const logoDataUrl of [null, undefined, "https://cdn/x.png"]) {
      const html = shoppingListHtml({
        list,
        clientName: "Ali",
        planTitle: "Kış",
        dietitian: { name: "Dyt. Ayşe", title: "Uzm. Dyt.", logoDataUrl },
      });
      expect(html).not.toContain('class="clinic-logo"');
      expect(html).toContain('<div class="dietitian text-only">');
      expect(html).toContain("Dyt. Ayşe");
      expect(html).toContain("Uzm. Dyt.");
    }
  });
});
