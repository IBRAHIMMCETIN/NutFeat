import { describe, expect, it } from "vitest";
import {
  buildWeeklyShoppingList,
  formatShoppingAmount,
  formatShoppingItemAmount,
  shoppingItemName,
  shoppingListToText,
  type FoodCategory,
} from "../src/index.js";

const plan = {
  meals: [
    {
      items: [
        { foodId: "egg", name: "Yumurta", grams: 100, portion: { count: 2, unit: "Adet" as const } },
        { foodId: "bread", name: "Tam Buğday Ekmeği", grams: 50 },
        { foodId: "milk", name: "Süt", grams: 200, measure: "ml" as const },
      ],
    },
    {
      items: [
        { foodId: "egg", name: "Yumurta", grams: 50, portion: { count: 1, unit: "Adet" as const } },
        { foodId: "bread", name: "Tam Buğday Ekmeği", grams: 25 },
        { name: "  Yeşillik ", grams: 30 },
        { name: "yeşillik", grams: 20 },
      ],
    },
  ],
};

const categories: Record<string, FoodCategory> = { egg: "EGG", bread: "BREAD_BAKERY", milk: "DAIRY" };

describe("buildWeeklyShoppingList", () => {
  const list = buildWeeklyShoppingList(plan, { categoryOf: (id) => categories[id] });

  it("besinleri birleştirip 7 günle çarpar", () => {
    const all = list.groups.flatMap((g) => g.items);
    const egg = all.find((i) => i.foodId === "egg")!;
    expect(egg.dailyAmount).toBe(150);
    expect(egg.totalAmount).toBe(1050);
    expect(egg.totalCount).toEqual({ count: 21, unit: "Adet" });
    expect(all.find((i) => i.foodId === "bread")?.totalAmount).toBe(525);
    expect(all.find((i) => i.foodId === "milk")).toMatchObject({ measure: "ml", totalAmount: 1400 });
    // Kataloğa bağlı olmayan kalemler normalize adla birleşir.
    expect(all.find((i) => i.foodId === null)?.totalAmount).toBe(350);
    expect(list.itemCount).toBe(4);
  });

  it("kategori sırasına göre gruplar, bilinmeyenleri 'Diğer'e koyar", () => {
    expect(list.groups.map((g) => g.category)).toEqual(["EGG", "DAIRY", "BREAD_BAKERY", "OTHER"]);
    expect(list.groups.at(-1)?.label).toBe("Diğer");
  });

  it("gün sayısı parametresine uyar", () => {
    const three = buildWeeklyShoppingList(plan, { days: 3 });
    expect(three.groups).toHaveLength(1);
    expect(three.groups[0]!.items.find((i) => i.foodId === "egg")?.totalAmount).toBe(450);
  });

  it("farklı birimlerle yazılan kalemde adet toplamı vermez", () => {
    const mixed = buildWeeklyShoppingList({
      meals: [
        {
          items: [
            { foodId: "b", name: "Ekmek", grams: 25, portion: { count: 1, unit: "Dilim" as const } },
            { foodId: "b", name: "Ekmek", grams: 40 },
          ],
        },
      ],
    });
    expect(mixed.groups[0]!.items[0]!.totalCount).toBeNull();
  });
});

describe("shoppingItemName", () => {
  it("adet önekini atar", () => {
    expect(shoppingItemName("2 Adet Yumurta (L · Çiğ)")).toBe("Yumurta (L · Çiğ)");
    expect(shoppingItemName("1,5 Dilim Tam Buğday Ekmeği")).toBe("Tam Buğday Ekmeği");
    expect(shoppingItemName("Lor Peyniri")).toBe("Lor Peyniri");
  });

  it("katalog adı verilirse onu kullanır", () => {
    const list = buildWeeklyShoppingList(
      { meals: [{ items: [{ foodId: "e", name: "2 Adet Yumurta (L)", grams: 100 }] }] },
      { nameOf: () => "Yumurta" },
    );
    expect(list.groups[0]!.items[0]!.name).toBe("Yumurta");
  });
});

describe("alışveriş listesi metinleri", () => {
  it("miktarları kg/L'ye çevirir", () => {
    expect(formatShoppingAmount(350, "g")).toBe("350 g");
    expect(formatShoppingAmount(1050, "g")).toBe("1,1 kg");
    expect(formatShoppingAmount(1400, "ml")).toBe("1,4 L");
  });

  it("kopyalanabilir düz metin üretir", () => {
    const list = buildWeeklyShoppingList(plan, { categoryOf: (id) => categories[id] });
    const egg = list.groups[0]!.items[0]!;
    expect(formatShoppingItemAmount(egg)).toBe("21 Adet (≈ 1,1 kg)");
    const text = shoppingListToText(list);
    expect(text.split("\n")[0]).toBe("Haftalık Alışveriş Listesi (7 gün)");
    expect(text).toContain("YUMURTA");
    expect(text).toContain("• Süt — 1,4 L");
  });
});
