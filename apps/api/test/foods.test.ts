import { readFileSync } from "node:fs";
import {
  dislikedFoodSuggestions,
  searchFoodsByName,
  COOK_REQUIRED_CATEGORIES,
  FOOD_CATEGORIES,
  FoodSeedEntrySchema,
  buildPortionLabel,
  normalizeFoodName,
} from "@nutfeat/shared";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import seed from "../seed/foods.tr.json" with { type: "json" };
import { Db } from "../src/shared/db/dynamo.js";
import { buildSeedItems } from "../src/scripts/seed-foods.js";
import { MemoryDynamo } from "./fakes/memory-dynamo.js";
import { bearer, createTestApp, request, sequentialIds } from "./helpers.js";

const entries = z.array(FoodSeedEntrySchema).parse(seed);

/** Pişirme kategorisinde olup hazır tüketilen bilinçli istisnalar. */
const READY_TO_EAT_EXCEPTIONS = new Set([
  "pastirma",
  "hindi-fume",
  "ton-baligi-konservesi-suda-suzulmus",
  "ton-baligi-konservesi-yagli-suzulmus",
  "kurutulmus-domates-yagsiz",
  "kurutulmus-domates-zeytinyagli",
]);

/** USDA'da lifin/kullanılabilir enerjinin Atwater tahmininden belirgin saptığı besinler. */
const ENERGY_CHECK_EXCEPTIONS = new Set([
  "yulaf-kepegi-cig",
  "kakao-tozu-sekersiz",
  "elma-sirkesi",
  // Şeker alkolü: karbonhidrat sayılır ama enerji vermez.
  "eritritol",
  // Karanfil: yüksek lif + uçucu yağ; USDA enerjisi Atwater tahmininin altında.
  "karanfil-toz",
]);

/** Ölçüsü ml olması gereken kategoriler. */
const LIQUID_CATEGORIES = new Set(["BEVERAGE", "ALCOHOL", "SOUP"]);

/** Hazır kategoride olup çiğ tartılan bilinçli istisnalar (ör. pişirilecek yufka hamuru). */
const RAW_DOUGH_EXCEPTIONS = new Set(["yufka-cig", "sucuk-cig"]);

describe("Besin seed dosyası (çiğ ağırlık standardı)", () => {
  it("en az 950 besin içerir; foodId'ler ve adlar benzersizdir", () => {
    expect(entries.length).toBeGreaterThanOrEqual(950);
    expect(new Set(entries.map((e) => e.foodId)).size).toBe(entries.length);
    expect(new Set(entries.map((e) => normalizeFoodName(e.name))).size).toBe(entries.length);
  });

  it("içecek, alkol ve çorbalar ml ölçüsündedir; porsiyon etiketleri birimle tutarlıdır", () => {
    for (const e of entries) {
      if (LIQUID_CATEGORIES.has(e.category)) expect(e.measure, e.foodId).toBe("ml");
      if (e.measure !== "ml") continue;
      for (const p of e.portions ?? []) {
        expect(p.label, e.foodId).toBe(buildPortionLabel(e, p));
        expect(p.label, e.foodId).not.toMatch(/\d g\)/);
        // "Bardak 1 Kutu" gibi çelişkili etiket yok: tekil porsiyonun etiketi kendi birimiyle başlar.
        if (!p.short) expect(p.label.startsWith(`1 ${p.unit ?? e.unit ?? "Adet"} `), e.foodId).toBe(true);
      }
    }
  });

  it("tüm kategoriler geçerlidir ve her kategori en az bir besin içerir", () => {
    for (const c of FOOD_CATEGORIES) expect(entries.some((e) => e.category === c)).toBe(true);
  });

  it("pişmiş değerli besinler (Pişmiş) etiketlidir ve -pismis kimliği taşır", () => {
    for (const e of entries.filter((x) => x.weightState === "COOKED")) {
      expect(e.requiresCooking, e.foodId).toBe(false);
      expect(e.displayLabel, e.foodId).toBe(`${e.name} (Pişmiş)`);
      expect(e.foodId.endsWith("-pismis"), e.foodId).toBe(true);
    }
  });

  it("et, tavuk, balık, yumurta, baklagil, tahıl ve sebzeler (Çiğ) etiketlidir", () => {
    for (const e of entries.filter(
      (x) => COOK_REQUIRED_CATEGORIES.has(x.category) && x.weightState === "RAW",
    )) {
      if (READY_TO_EAT_EXCEPTIONS.has(e.foodId)) {
        expect(e.requiresCooking, e.foodId).toBe(false);
        continue;
      }
      expect(e.requiresCooking, e.foodId).toBe(true);
      expect(e.displayLabel, e.foodId).toBe(`${e.name} (Çiğ)`);
      expect(e.foodId.endsWith("-cig"), e.foodId).toBe(true);
    }
  });

  it("meyve, süt ürünleri, peynir ve kuruyemişler (Çiğ) ibaresi taşımaz", () => {
    for (const e of entries.filter(
      (x) => !COOK_REQUIRED_CATEGORIES.has(x.category) && x.weightState === "RAW",
    )) {
      if (RAW_DOUGH_EXCEPTIONS.has(e.foodId)) {
        expect(e.displayLabel).toBe(`${e.name} (Çiğ)`);
        continue;
      }
      expect(e.requiresCooking, e.foodId).toBe(false);
      expect(e.displayLabel, e.foodId).toBe(e.name);
    }
  });

  it("kalori değeri makrolarla tutarlıdır (Atwater ±%15 veya ±15 kcal)", () => {
    for (const e of entries) {
      // Alkol enerjisi (7 kcal/g) makrolarda yer almaz; alkollü içecekler bu kontrolün dışındadır.
      if (ENERGY_CHECK_EXCEPTIONS.has(e.foodId) || e.category === "ALCOHOL") continue;
      const p = e.per100g;
      const fiber = p.fiber ?? 0;
      const estimate = 4 * p.protein + 4 * (p.carbs - fiber) + 2 * fiber + 9 * p.fat;
      const diff = Math.abs(estimate - p.kcal);
      expect(diff <= 15 || diff / p.kcal <= 0.15, `${e.foodId}: ${p.kcal} vs ${estimate}`).toBe(true);
    }
  });

  it("docs/FOOD_CATALOG.md seed ile senkrondur", () => {
    const catalog = readFileSync(new URL("../../../docs/FOOD_CATALOG.md", import.meta.url), "utf8");
    expect(catalog).toContain(`**Toplam:** ${entries.length} besin`);
    for (const e of entries) expect(catalog, e.foodId).toContain(`| ${e.displayLabel} |`);
  });

  it("seed öğeleri global kapsam anahtarları ve arama indeksiyle üretilir", () => {
    const items = buildSeedItems("2026-12-05T10:00:00.000Z");
    const chicken = items.find((i) => i.foodId === "tavuk-gogsu-derisiz-cig");
    expect(chicken).toMatchObject({
      PK: "FOOD#GLOBAL",
      SK: "ITEM#tavuk-gogsu-derisiz-cig",
      GSI1PK: "FOOD_SEARCH#GLOBAL",
      GSI1SK: "tavuk gogsu derisiz#tavuk-gogsu-derisiz-cig",
      displayLabel: "Tavuk Göğsü (Derisiz) (Çiğ)",
      weightState: "RAW",
      scope: "GLOBAL",
    });
  });
});

function setup() {
  const mem = new MemoryDynamo().seed(...buildSeedItems("2026-12-05T10:00:00.000Z"));
  const { app } = createTestApp(undefined, {
    db: new Db(mem.client, "nutfeat-test"),
    newId: sequentialIds("food"),
  });
  return { app, mem };
}

const postFood = (body: unknown, who: Parameters<typeof bearer>[0]) =>
  request({
    method: "POST",
    path: "/api/foods",
    headers: { ...bearer(who), "content-type": "application/json" },
    rawBody: JSON.stringify(body),
  });

describe("GET /api/foods", () => {
  it("Türkçe karakterden bağımsız önek araması yapar", async () => {
    const { app } = setup();
    const res = await app.handle(
      request({ path: "/api/foods", query: { q: "Tavuk Göğ" }, headers: bearer("clientX") }),
    );
    expect(res.status).toBe(200);
    const items = (res.body as { items: { displayLabel: string }[] }).items;
    const labels = items.map((i) => i.displayLabel);
    expect(labels).toContain("Tavuk Göğsü (Derisiz) (Çiğ)");
    expect(labels).toContain("Tavuk Göğsü (Izgara) (Pişmiş)");
  });

  it.each([
    ["cig kofte", "Çiğ Köfte"],
    ["ÇİĞ KÖFTE", "Çiğ Köfte"],
    ["iskender", "İskender Kebap"],
    ["ISKENDER", "İskender Kebap"],
    ["köfte", "Köfte"],
    ["mercimek corba", "Mercimek Çorbası"],
    ["turk kahvesi", "Türk Kahvesi"],
  ])("Türkçe karakter duyarsız, kelime bazlı arama: %s", async (q, expected) => {
    const { app } = setup();
    const res = await app.handle(request({ path: "/api/foods", query: { q }, headers: bearer("clientX") }));
    expect(res.status).toBe(200);
    const items = (res.body as { items: { name: string }[] }).items;
    expect(items.length, q).toBeGreaterThan(0);
    expect(
      items.every((i) => normalizeFoodName(i.name).includes(normalizeFoodName(expected).split(" ")[0]!)),
    ).toBe(true);
    expect(
      items.some((i) => i.name.includes(expected)),
      q,
    ).toBe(true);
  });

  it("çok kısa aramayı reddeder", async () => {
    const { app } = setup();
    const res = await app.handle(
      request({ path: "/api/foods", query: { q: "t" }, headers: bearer("dietitianA") }),
    );
    expect(res.status).toBe(400);
  });

  it("arama olmadan global kataloğu sayfalı listeler", async () => {
    const { app } = setup();
    const first = await app.handle(
      request({ path: "/api/foods", query: { limit: "50" }, headers: bearer("dietitianA") }),
    );
    const body = first.body as { items: unknown[]; nextCursor: string | null };
    expect(body.items).toHaveLength(50);
    expect(body.nextCursor).not.toBeNull();
    const second = await app.handle(
      request({
        path: "/api/foods",
        query: { limit: "50", cursor: body.nextCursor! },
        headers: bearer("dietitianA"),
      }),
    );
    expect((second.body as { items: unknown[] }).items).toHaveLength(50);
  });

  it("token olmadan 401", async () => {
    const { app } = setup();
    expect((await app.handle(request({ path: "/api/foods", query: { q: "elma" } }))).status).toBe(401);
  });
});

describe("POST /api/foods ve kiracı izolasyonu", () => {
  it("diyetisyen kendi kiracısına besin ekler; tenantId JWT'den gelir", async () => {
    const { app, mem } = setup();
    const res = await app.handle(
      postFood(
        {
          name: "Ev Yapımı Tavuk Sote",
          category: "POULTRY",
          per100g: { kcal: 150, protein: 20, carbs: 3, fat: 6 },
          tenantId: "tenantB",
        },
        "dietitianA",
      ),
    );
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      foodId: "food-1",
      scope: "TENANT",
      requiresCooking: true,
      weightState: "RAW",
      displayLabel: "Ev Yapımı Tavuk Sote (Çiğ)",
    });
    expect(mem.getItem("FOOD#TENANT#tenantA", "ITEM#food-1")).toBeDefined();
    expect(mem.all().some((i) => String(i.PK).includes("tenantB"))).toBe(false);
  });

  it("pişmiş değerli besin (Pişmiş) etiketi alır", async () => {
    const { app } = setup();
    const res = await app.handle(
      postFood(
        {
          name: "Pirinç Pilavı",
          category: "GRAIN",
          weightState: "COOKED",
          per100g: { kcal: 130, protein: 2.7, carbs: 28, fat: 0.3 },
        },
        "dietitianA",
      ),
    );
    expect(res.body).toMatchObject({ displayLabel: "Pirinç Pilavı (Pişmiş)", weightState: "COOKED" });
  });

  it("A kiracısının özel besini A'nın danışanına görünür, B'ye görünmez", async () => {
    const { app } = setup();
    await app.handle(
      postFood(
        {
          name: "Tavuklu Salata Özel",
          category: "OTHER",
          per100g: { kcal: 120, protein: 12, carbs: 5, fat: 6 },
        },
        "dietitianA",
      ),
    );
    const search = (who: Parameters<typeof bearer>[0]) =>
      app.handle(request({ path: "/api/foods", query: { q: "tavuklu" }, headers: bearer(who) }));

    const forClientX = (await search("clientX")).body as { items: { foodId: string }[] };
    const forDietitianB = (await search("dietitianB")).body as { items: { foodId: string }[] };
    const forAdmin = (await search("admin")).body as { items: { foodId: string }[] };
    expect(forClientX.items.map((i) => i.foodId)).toContain("food-1");
    expect(forDietitianB.items.map((i) => i.foodId)).not.toContain("food-1");
    expect(forAdmin.items.map((i) => i.foodId)).not.toContain("food-1");
  });

  it("danışan besin ekleyemez (403), geçersiz gövde 400", async () => {
    const { app } = setup();
    const body = { name: "X", per100g: { kcal: 1, protein: 0, carbs: 0, fat: 0 } };
    expect((await app.handle(postFood(body, "clientX"))).status).toBe(403);
    expect((await app.handle(postFood({ name: "" }, "dietitianA"))).status).toBe(400);
  });

  it("başka kiracının listesini scope=TENANT ile göremez", async () => {
    const { app } = setup();
    await app.handle(
      postFood(
        { name: "A Özel", category: "OTHER", per100g: { kcal: 100, protein: 1, carbs: 20, fat: 1 } },
        "dietitianA",
      ),
    );
    const res = await app.handle(
      request({ path: "/api/foods", query: { scope: "TENANT" }, headers: bearer("dietitianB") }),
    );
    expect((res.body as { items: unknown[] }).items).toHaveLength(0);
  });
});

describe("İçeceklerde ml birimi", () => {
  it("plan ve öğün kalemleri katalogdan ml ölçüsünü sabitler; katı besinler gram kalır", async () => {
    const { resolveItemAmount } = await import("../src/modules/foods/food-macros.js");
    const { foodFromSeed } = await import("../src/modules/foods/foods.repository.js");
    const kola = foodFromSeed(entries.find((e) => e.foodId === "kola")!);
    const ayran = foodFromSeed(entries.find((e) => e.foodId === "ayran")!);
    const elma = foodFromSeed(entries.find((e) => e.foodId === "elma")!);
    expect(resolveItemAmount(kola, { portion: { key: "Kutu", count: 1 } })).toMatchObject({
      grams: 330,
      measure: "ml",
      name: "1 Kutu Kola",
    });
    expect(resolveItemAmount(ayran, { portion: { key: "Kutu", count: 1 } })).toMatchObject({
      grams: 300,
      measure: "ml",
      name: "1 Kutu Ayran",
    });
    expect(resolveItemAmount(kola, { grams: 200 }).measure).toBe("ml");
    expect(resolveItemAmount(elma, { grams: 150 }).measure).toBeUndefined();
  });
});

describe("Baharat & aromatik kapsamı", () => {
  it("yaygın baharat ve aromatikler katalogda aranabilir", () => {
    const names = entries.map((e) => normalizeFoodName(e.name));
    for (const spice of [
      "tarcin",
      "karabiber",
      "pul biber",
      "kirmizi toz biber",
      "kimyon",
      "kekik",
      "nane",
      "zerdecal",
      "zencefil",
      "sumak",
      "isot",
      "kori",
      "kisnis",
      "karanfil",
      "muskat",
      "vanilya",
      "hardal",
      "sarimsak",
      "sogan",
      "maydanoz",
      "dereotu",
      "roka",
      "feslegen",
    ]) {
      expect(
        names.some((n) => n.includes(spice)),
        spice,
      ).toBe(true);
    }
  });
});

describe("Sevilmeyen besin otomatik tamamlama (katalog araması)", () => {
  it("Türkçe karakter duyarsız arama baharatları bulur ve etiket önerir", () => {
    const tarcin = searchFoodsByName(entries, "tarcin", 20);
    expect(tarcin[0]?.name).toBe("Tarçın (Toz)");
    expect(dislikedFoodSuggestions(tarcin, [])[0]).toBe("Tarçın");
    expect(dislikedFoodSuggestions(searchFoodsByName(entries, "kisnis", 20), [])).toContain("Taze Kişniş");
    expect(dislikedFoodSuggestions(searchFoodsByName(entries, "İSOT", 20), [])).toContain("İsot");
    expect(dislikedFoodSuggestions(searchFoodsByName(entries, "tarçın", 20), ["Tarçın"])).not.toContain(
      "Tarçın",
    );
  });
});
