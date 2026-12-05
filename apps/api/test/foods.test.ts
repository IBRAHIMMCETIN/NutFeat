import { readFileSync } from "node:fs";
import { COOK_REQUIRED_CATEGORIES, FOOD_CATEGORIES, FoodSeedEntrySchema } from "@nutfeat/shared";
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
]);

/** USDA'da lifin/kullanılabilir enerjinin Atwater tahmininden belirgin saptığı besinler. */
const ENERGY_CHECK_EXCEPTIONS = new Set(["yulaf-kepegi-cig", "kakao-tozu-sekersiz", "elma-sirkesi"]);

/** Hazır kategoride olup çiğ tartılan bilinçli istisnalar (ör. pişirilecek yufka hamuru). */
const RAW_DOUGH_EXCEPTIONS = new Set(["yufka-cig", "sucuk-cig"]);

describe("Besin seed dosyası (çiğ ağırlık standardı)", () => {
  it("en az 180 besin içerir ve foodId'ler benzersizdir", () => {
    expect(entries.length).toBeGreaterThanOrEqual(180);
    expect(new Set(entries.map((e) => e.foodId)).size).toBe(entries.length);
  });

  it("tüm kategoriler geçerlidir ve her kategori en az bir besin içerir", () => {
    for (const c of FOOD_CATEGORIES) expect(entries.some((e) => e.category === c)).toBe(true);
  });

  it("tüm değerler RAW ağırlık durumundadır", () => {
    expect(entries.every((e) => e.weightState === "RAW")).toBe(true);
  });

  it("et, tavuk, balık, yumurta, baklagil, tahıl ve sebzeler (Çiğ) etiketlidir", () => {
    for (const e of entries.filter((x) => COOK_REQUIRED_CATEGORIES.has(x.category))) {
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
    for (const e of entries.filter((x) => !COOK_REQUIRED_CATEGORIES.has(x.category))) {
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
    expect(items.map((i) => i.displayLabel)).toEqual(["Tavuk Göğsü (Derisiz) (Çiğ)"]);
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
