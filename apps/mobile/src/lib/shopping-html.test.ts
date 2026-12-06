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
      dietitianName: "Dyt. Ayşe",
    });
    expect(html).toContain("Yumurta &lt;L&gt;");
    expect(html).toContain("Ali &amp; Veli");
    expect(html).toContain("700 g");
    expect(html).toContain("<h2>Yumurta</h2>");
    expect(html).toContain("Dyt. Ayşe");
    expect(html).toMatch(
      /<header>\s*<div class="head"><img class="mark" src="data:image\/png;base64,iVBORw0KGgo/,
    );
  });
});
