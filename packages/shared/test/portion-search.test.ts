import { describe, expect, it } from "vitest";
import {
  buildPortionLabel,
  formatPortionItemName,
  portionOptionLabel,
  portionUnitOf,
  searchFoodsByName,
} from "../src/index.js";

describe("porsiyon birimi ve etiketleri", () => {
  const ayran = { unit: "Bardak" as const, measure: "ml" as const };

  it("porsiyona özel birim besinin biriminden önce gelir", () => {
    expect(portionUnitOf(ayran, { unit: "Kutu" })).toBe("Kutu");
    expect(portionUnitOf(ayran, {})).toBe("Bardak");
    expect(portionUnitOf({}, {})).toBe("Adet");
  });

  it("içeceklerde ml, katılarda ≈ g kullanılır; birimler çakışmaz", () => {
    expect(portionOptionLabel(ayran, { short: "", grams: 200 })).toBe("1 Bardak (200 ml)");
    expect(portionOptionLabel(ayran, { short: "", grams: 300, unit: "Kutu" })).toBe("1 Kutu (300 ml)");
    expect(portionOptionLabel({ unit: "Bardak", measure: "ml" }, { short: "Küçük", grams: 250 })).toBe(
      "Bardak · Küçük (250 ml)",
    );
    expect(portionOptionLabel({ unit: "Adet" }, { short: "L", grams: 60 })).toBe("Adet · L (≈ 60 g)");
    expect(buildPortionLabel({ unit: "Şişe", measure: "ml" }, { short: "", grams: 500 })).toBe(
      "1 Şişe (500 ml)",
    );
  });

  it("liste adı porsiyonun kendi birimini kullanır", () => {
    const food = { name: "Ayran", displayLabel: "Ayran", requiresCooking: false };
    expect(formatPortionItemName(food, { count: 1, short: "", unit: "Kutu" })).toBe("1 Kutu Ayran");
  });
});

describe("searchFoodsByName", () => {
  const foods = [
    { name: "Çiğ Köfte (Porsiyon, Lavaşsız)" },
    { name: "Çiğ Köfte Dürüm" },
    { name: "İnegöl Köfte" },
    { name: "İskender Kebap (Tam Porsiyon)" },
    { name: "Tavuk İskender" },
    { name: "Kuru Fasulye" },
  ];

  it("Türkçe karakter ve büyük/küçük harf duyarsızdır", () => {
    expect(searchFoodsByName(foods, "cig kofte", 10).map((f) => f.name)).toEqual([
      "Çiğ Köfte Dürüm",
      "Çiğ Köfte (Porsiyon, Lavaşsız)",
    ]);
    expect(searchFoodsByName(foods, "ÇİĞ KÖFTE", 10)).toHaveLength(2);
  });

  it("adın ortasındaki kelimeleri de bulur, tam önek eşleşmesi önce gelir", () => {
    expect(searchFoodsByName(foods, "iskender", 10).map((f) => f.name)).toEqual([
      "İskender Kebap (Tam Porsiyon)",
      "Tavuk İskender",
    ]);
    expect(searchFoodsByName(foods, "köfte", 10)).toHaveLength(3);
    expect(searchFoodsByName(foods, "fasulye", 1)).toEqual([{ name: "Kuru Fasulye" }]);
    expect(searchFoodsByName(foods, "   ", 10)).toEqual([]);
  });
});
