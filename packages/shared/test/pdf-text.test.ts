import { describe, expect, it } from "vitest";
import {
  buildWeeklyShoppingList,
  formatShoppingItemAmount,
  insertEmoji,
  messagePreview,
  nameHasPortion,
  planDisplayTitle,
  planTitleWithoutClient,
  stripEmoji,
} from "../src/index.js";

describe("stripEmoji (PDF notdef temizliği)", () => {
  it("emoji, ZWJ dizileri, ten tonları ve bayrakları temizler; boşluğu sadeleştirir", () => {
    expect(stripEmoji("Harika gidiyorsun 👏💪 devam!")).toBe("Harika gidiyorsun devam!");
    expect(stripEmoji("🥗 Akşam salata")).toBe("Akşam salata");
    expect(stripEmoji("Su içmeyi unutma 💧.")).toBe("Su içmeyi unutma.");
    expect(stripEmoji("Koşu 🏃‍♀️ + yürüyüş 👍🏽 🇹🇷")).toBe("Koşu + yürüyüş");
    expect(stripEmoji("⚖️Tartı")).toBe("Tartı");
  });

  it("Türkçe karakterleri, sayıları ve metnin kendi boşluklarını korur", () => {
    const s = "08:00  ·  Kahvaltı — Çiğ süt, ışık, ©2026 ™";
    expect(stripEmoji(s)).toBe(s);
    expect(stripEmoji("Satır 1 🍎\nSatır 2")).toBe("Satır 1\nSatır 2");
  });
});

describe("plan başlığı", () => {
  it("ilk kelimeyle kısalmış danışan adını tam ada tamamlar", () => {
    expect(planDisplayTitle("Danışan — Beslenme Planı", "Danışan 1")).toBe("Danışan 1 — Beslenme Planı");
    expect(planDisplayTitle("Ali — Beslenme Planı", "Ali Demir")).toBe("Ali Demir — Beslenme Planı");
    expect(planDisplayTitle("Ali — Beslenme Planı", "Alican Demir")).toBe("Ali — Beslenme Planı");
    expect(planDisplayTitle("Kış Detoks", "Ali Demir")).toBe("Kış Detoks");
  });

  it("danışan adı ayrıca yazılırken başlıktaki adı tekrarlamaz", () => {
    expect(planTitleWithoutClient("Danışan — Beslenme Planı", "Danışan 1")).toBe("Beslenme Planı");
    expect(planTitleWithoutClient("Kış Detoks", "Ali")).toBe("Kış Detoks");
  });
});

describe("adet bilgisi ve yumurta birimi", () => {
  it("besin adında porsiyon/adet bilgisini tanır", () => {
    expect(nameHasPortion("1 Adet Muz (Orta)")).toBe(true);
    expect(nameHasPortion("8 Adet Fındık")).toBe(true);
    expect(nameHasPortion("3 adet Lahmacun")).toBe(true);
    expect(nameHasPortion("Yulaf Ezmesi")).toBe(false);
    expect(nameHasPortion("Omega 3 Kapsül")).toBe(false);
  });

  it("gramla yazılan yumurtayı 60 g baz alarak adet + kg ile gösterir", () => {
    const list = buildWeeklyShoppingList({
      meals: [
        { items: [{ name: "Haşlanmış Yumurta", grams: 120 }] },
        { items: [{ name: "Haşlanmış Yumurta", grams: 34 }] },
      ],
    });
    expect(formatShoppingItemAmount(list.groups[0]!.items[0]!)).toBe("18 Adet (≈ 1,1 kg)");
  });
});

describe("emoji güvenli mesaj yardımcıları", () => {
  it("önizleme emojiyi yarıdan bölmez", () => {
    const out = messagePreview("abc🏃‍♀️def", 6);
    expect(out).toBe("abc…");
    expect(out).not.toMatch(/[\uD800-\uDFFF](?![\uDC00-\uDFFF])/u);
    expect(messagePreview("😊😊😊😊", 4)).toBe("😊…");
  });

  it("imlecin olduğu yere emoji ekler, sınırı aşarsa metni değiştirmez", () => {
    expect(insertEmoji("Merhaba", { start: 7, end: 7 }, " 👋")).toEqual({ text: "Merhaba 👋", caret: 10 });
    expect(insertEmoji("ab", { start: 1, end: 1 }, "😊")).toEqual({ text: "a😊b", caret: 3 });
    expect(insertEmoji("ab", null, "💧")).toEqual({ text: "ab💧", caret: 4 });
    expect(insertEmoji("abc", { start: 3, end: 3 }, "😊", 4)).toEqual({ text: "abc", caret: 3 });
  });
});
