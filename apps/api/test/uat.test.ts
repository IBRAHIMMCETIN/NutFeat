import { describe, expect, it } from "vitest";
import { buildSeedItems } from "../src/scripts/seed-foods.js";
import { Db } from "../src/shared/db/dynamo.js";
import { MemoryDynamo } from "./fakes/memory-dynamo.js";
import { bearer, createTestApp, request, sequentialIds } from "./helpers.js";

const targets = { kcal: 1800, protein: 110, carbs: 180, fat: 60, waterMl: 2500 };
const prefs = {
  mealReminders: true,
  waterReminders: true,
  supplementReminders: true,
  progressPhotoReminders: true,
  dietitianComments: true,
};
const profile = (tenantId: string, clientId: string, fullName: string) => ({
  PK: `TENANT#${tenantId}`,
  SK: `CLIENT#${clientId}`,
  clientId,
  tenantId,
  fullName,
  email: `${clientId}@example.com`,
  targets,
  notificationPrefs: prefs,
  status: "ACTIVE",
  kvkkAcceptedAt: "2026-12-01T08:00:00.000Z",
  kvkkExplicitConsentVersion: "1.0",
  createdAt: "2026-12-01T08:00:00.000Z",
  updatedAt: "2026-12-01T08:00:00.000Z",
});

const DATE = "2026-12-05";
type Who = Parameters<typeof bearer>[0];

function setup() {
  const mem = new MemoryDynamo().seed(
    ...buildSeedItems("2026-12-01T00:00:00.000Z"),
    profile("tenantA", "clientX", "Ali Demir"),
    profile("tenantB", "clientZ", "Mert Can"),
  );
  const { app } = createTestApp(undefined, {
    db: new Db(mem.client, "nutfeat-test"),
    newId: sequentialIds("id"),
  });
  const call = (method: string, path: string, who: Who, body?: unknown, query?: Record<string, string>) =>
    app.handle(
      request({
        method,
        path,
        ...(query ? { query } : {}),
        headers: { ...bearer(who), ...(body !== undefined ? { "content-type": "application/json" } : {}) },
        rawBody: body === undefined ? null : JSON.stringify(body),
      }),
    );
  return { mem, call };
}

const eggs = { foodId: "yumurta-butun-cig", portion: { key: "L", count: 2 } };

describe("Adet + boyut porsiyonları", () => {
  it("öğün kaydında gram katalog porsiyonundan hesaplanır ve ad açıkça yazılır", async () => {
    const { call } = setup();
    const res = await call("POST", "/api/meal-logs", "clientX", {
      date: DATE,
      mealType: "BREAKFAST",
      items: [
        eggs,
        { foodId: "tam-bugday-ekmegi", portion: { key: "İnce", count: 2 } },
        { foodId: "yesil-zeytin", portion: { key: "Adet", count: 5 } },
      ],
    });
    expect(res.status).toBe(201);
    const items = (
      res.body as { meal: { items: { name: string; grams: number; kcal: number; portion?: unknown }[] } }
    ).meal.items;
    expect(items.map((i) => [i.name, i.grams])).toEqual([
      ["2 Adet Yumurta (L · Çiğ)", 120],
      ["2 Dilim Tam Buğday Ekmeği (İnce)", 40],
      ["5 Adet Yeşil Zeytin", 20],
    ]);
    expect(items[0]).toMatchObject({
      kcal: 172,
      portion: { key: "L", count: 2, unit: "Adet", gramsPerUnit: 60 },
    });
  });

  it("istemcinin gönderdiği gram porsiyonla birlikte gelirse yok sayılır", async () => {
    const { call } = setup();
    const res = await call("POST", "/api/meal-logs", "clientX", {
      date: DATE,
      mealType: "BREAKFAST",
      items: [{ ...eggs, grams: 999 }],
    });
    expect((res.body as { meal: { items: { grams: number }[] } }).meal.items[0]!.grams).toBe(120);
  });

  it("tanımsız porsiyon 400, ne gram ne porsiyon 400", async () => {
    const { call } = setup();
    const bad = await call("POST", "/api/meal-logs", "clientX", {
      date: DATE,
      mealType: "BREAKFAST",
      items: [{ foodId: "yumurta-butun-cig", portion: { key: "XXL", count: 1 } }],
    });
    expect(bad.status).toBe(400);
    const none = await call("POST", "/api/meal-logs", "clientX", {
      date: DATE,
      mealType: "BREAKFAST",
      items: [{ foodId: "yumurta-butun-cig" }],
    });
    expect(none.status).toBe(400);
  });

  it("diyet planında porsiyon seçimi gram, ad ve makrolara yansır", async () => {
    const { call } = setup();
    const res = await call("POST", "/api/clients/clientX/diet-plans", "dietitianA", {
      title: "Plan 🥗",
      startDate: "2026-12-01",
      dailyTargets: targets,
      notes: "Bol su için 💧, şekerli içeceklere dikkat ⚠️",
      meals: [
        {
          type: "BREAKFAST",
          scheduledTime: "08:30",
          targetKcal: 400,
          items: [{ foodId: "yumurta-butun-cig", name: "x", grams: 1, portion: { key: "M", count: 2 } }],
          note: "Yumurtayı haşlayın 🍳",
        },
      ],
    });
    expect(res.status).toBe(201);
    const plan = (
      res.body as {
        plan: {
          notes: string;
          meals: { note: string; items: { name: string; grams: number; macros: { kcal: number } }[] }[];
        };
      }
    ).plan;
    expect(plan.meals[0]!.items[0]).toMatchObject({
      name: "2 Adet Yumurta (M · Çiğ)",
      grams: 100,
      macros: { kcal: 143 },
    });
    expect(plan.notes).toBe("Bol su için 💧, şekerli içeceklere dikkat ⚠️");
    expect(plan.meals[0]!.note).toBe("Yumurtayı haşlayın 🍳");
  });

  it("besinler kimlikle getirilir (plan düzenleme), porsiyonlarıyla", async () => {
    const { call } = setup();
    const res = await call("GET", "/api/foods/by-ids", "dietitianA", undefined, {
      ids: "yumurta-butun-cig,elma,yok",
    });
    expect(res.status).toBe(200);
    const items = (res.body as { items: { foodId: string; portions?: { key: string }[] }[] }).items;
    expect(items.map((i) => i.foodId).sort()).toEqual(["elma", "yumurta-butun-cig"]);
    expect(items.find((i) => i.foodId === "elma")?.portions?.map((p) => p.key)).toEqual([
      "Küçük",
      "Orta",
      "Büyük",
    ]);
  });
});

describe("Plana Uygun Değil (NEEDS_REVISION)", () => {
  async function logAndFlag(call: ReturnType<typeof setup>["call"]) {
    await call("POST", "/api/meal-logs", "clientX", {
      date: DATE,
      mealType: "LUNCH",
      mealId: "m1",
      items: [eggs],
    });
    return call("POST", "/api/meal-logs/m1/review", "dietitianA", {
      clientId: "clientX",
      date: DATE,
      outcome: "NEEDS_REVISION",
      comment: "Öğle yemeği plana uygun değil ⚠️ bir dahaki sefere salata ekleyelim 🥗",
    });
  }

  it("durumu ve emojili yorumu kaydeder; günlük makro toplamları değişmez", async () => {
    const { call, mem } = setup();
    const before = mem.getItem(`CLIENT#clientX#${DATE}`, "SUMMARY");
    const flag = await logAndFlag(call);
    expect(flag.status).toBe(200);
    expect(mem.getItem(`CLIENT#clientX#${DATE}`, "MEAL#LUNCH#m1")).toMatchObject({
      reviewStatus: "NEEDS_REVISION",
      GSI1PK: "TENANT#tenantA#REVIEW#NEEDS_REVISION",
      dietitianComment: "Öğle yemeği plana uygun değil ⚠️ bir dahaki sefere salata ekleyelim 🥗",
    });
    const summary = mem.getItem(`CLIENT#clientX#${DATE}`, "SUMMARY");
    expect(before).toBeUndefined();
    expect(summary).toMatchObject({ consumedKcal: 172, consumedProtein: 15.1, version: 1 });
    const day = await call("GET", `/api/clients/clientX/days/${DATE}`, "clientX");
    expect(day.body).toMatchObject({ summary: { consumedKcal: 172 } });
  });

  it("İncelenenler arşivi onaylanan ve uyarılan öğünleri en yeni önce listeler", async () => {
    const { call } = setup();
    await logAndFlag(call);
    await call("POST", "/api/meal-logs", "clientX", {
      date: DATE,
      mealType: "DINNER",
      mealId: "m2",
      items: [eggs],
    });
    await call("POST", "/api/meal-logs/m2/review", "dietitianA", { clientId: "clientX", date: DATE });
    const res = await call("GET", "/api/reviews/history", "dietitianA");
    expect(res.status).toBe(200);
    const items = (res.body as { items: { mealId: string; reviewStatus: string; clientName: string }[] })
      .items;
    expect(items.map((i) => [i.mealId, i.reviewStatus])).toEqual(
      expect.arrayContaining([
        ["m1", "NEEDS_REVISION"],
        ["m2", "REVIEWED"],
      ]),
    );
    expect(items[0]!.clientName).toBe("Ali Demir");
    const other = await call("GET", "/api/reviews/history", "dietitianB");
    expect((other.body as { items: unknown[] }).items).toHaveLength(0);
    expect((await call("GET", "/api/reviews/history", "clientX")).status).toBe(403);
  });

  it("danışan bu arada öğünü güncellediyse yorum üzerine yazmaz (409 MEAL_CHANGED)", async () => {
    const { call, mem } = setup();
    await call("POST", "/api/meal-logs", "clientX", {
      date: DATE,
      mealType: "LUNCH",
      mealId: "m1",
      items: [eggs],
    });
    const stale = mem.getItem(`CLIENT#clientX#${DATE}`, "MEAL#LUNCH#m1")!;
    mem.seed({ ...stale, updatedAt: "2026-12-05T11:00:00.000Z" });
    const original = mem.client.send;
    let first = true;
    const db = new Db(
      {
        send: async (cmd: unknown) => {
          const result = await original(cmd as never);
          if (first && (cmd as { constructor: { name: string } }).constructor.name === "QueryCommand") {
            first = false;
            mem.seed({ ...stale, updatedAt: "2026-12-05T11:30:00.000Z" });
          }
          return result;
        },
      } as never,
      "nutfeat-test",
    );
    const { app } = createTestApp(undefined, { db });
    const res = await app.handle(
      request({
        method: "POST",
        path: "/api/meal-logs/m1/review",
        headers: { ...bearer("dietitianA"), "content-type": "application/json" },
        rawBody: JSON.stringify({ clientId: "clientX", date: DATE }),
      }),
    );
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ error: { code: "MEAL_CHANGED" } });
  });
});

describe("Emoji (4 bayt UTF-8)", () => {
  it("danışan notu emojiyle aynen saklanır ve döner", async () => {
    const { call } = setup();
    const res = await call("POST", "/api/meal-logs", "clientX", {
      date: DATE,
      mealType: "SNACK_2",
      items: [{ foodId: "elma", portion: { key: "Orta", count: 1 } }],
      clientNote: "Çok lezzetliydi 😋🍎",
    });
    expect((res.body as { meal: { clientNote: string; items: { name: string }[] } }).meal).toMatchObject({
      clientNote: "Çok lezzetliydi 😋🍎",
      items: [{ name: "1 Adet Elma (Orta)" }],
    });
  });
});
