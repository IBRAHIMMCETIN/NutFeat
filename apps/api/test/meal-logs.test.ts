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
    profile("tenantA", "clientY", "Zeynep Kaya"),
    profile("tenantB", "clientZ", "Mert Can"),
  );
  const { app } = createTestApp(undefined, {
    db: new Db(mem.client, "nutfeat-test"),
    newId: sequentialIds("id"),
  });
  const call = (method: string, path: string, who: Who, body?: unknown) =>
    app.handle(
      request({
        method,
        path,
        headers: { ...bearer(who), ...(body !== undefined ? { "content-type": "application/json" } : {}) },
        rawBody: body === undefined ? null : JSON.stringify(body),
      }),
    );
  return { app, mem, call };
}

const breakfast = (extra: Record<string, unknown> = {}) => ({
  date: DATE,
  mealType: "BREAKFAST",
  items: [
    { foodId: "yulaf-ezmesi-cig", grams: 40 },
    { foodId: "yumurta-butun-cig", grams: 100 },
  ],
  ...extra,
});

async function publishPlan(call: ReturnType<typeof setup>["call"]) {
  return call("POST", "/api/clients/clientX/diet-plans", "dietitianA", {
    title: "Aralık",
    startDate: "2026-12-01",
    dailyTargets: targets,
    meals: [
      {
        type: "BREAKFAST",
        scheduledTime: "08:30",
        targetKcal: 450,
        items: [
          {
            foodId: "yulaf-ezmesi-cig",
            name: "Yulaf Ezmesi (Çiğ)",
            grams: 40,
            macros: { kcal: 9999, protein: 0, carbs: 0, fat: 0, fiber: 0 },
          },
          { name: "Bitki çayı", grams: 200 },
        ],
      },
      { type: "LUNCH", scheduledTime: "13:00", targetKcal: 600, items: [] },
      { type: "SNACK_2", scheduledTime: "16:30", targetKcal: 200, items: [] },
      { type: "DINNER", scheduledTime: "19:30", targetKcal: 550, items: [] },
    ],
  });
}

describe("Diyet planı öğün makroları", () => {
  it("sunucu katalogdan kalori/makro hesaplar; istemci değerini yok sayar", async () => {
    const { call } = setup();
    const res = await publishPlan(call);
    expect(res.status).toBe(201);
    const meal = (
      res.body as { plan: { meals: { type: string; items: { macros?: unknown }[]; totals?: unknown }[] } }
    ).plan.meals[0]!;
    expect(meal.items[0]!.macros).toEqual({ kcal: 156, protein: 6.8, carbs: 26.5, fat: 2.8, fiber: 4.2 });
    expect(meal.items[1]!.macros).toBeUndefined();
    expect(meal.totals).toEqual({ kcal: 156, protein: 6.8, carbs: 26.5, fat: 2.8, fiber: 4.2 });
  });

  it("katalogda olmayan besin 400 UNKNOWN_FOOD", async () => {
    const { call } = setup();
    const res = await call("POST", "/api/clients/clientX/diet-plans", "dietitianA", {
      title: "X",
      startDate: "2026-12-01",
      dailyTargets: targets,
      meals: [
        {
          type: "LUNCH",
          scheduledTime: "13:00",
          targetKcal: 500,
          items: [{ foodId: "yok", name: "Yok", grams: 10 }],
        },
      ],
    });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: { code: "UNKNOWN_FOOD" } });
  });
});

describe("POST /api/meal-logs/upload-url", () => {
  it("danışanın kendi kiracı/danışan önekiyle 60 sn'lik PUT URL'i üretir", async () => {
    const { call } = setup();
    const res = await call("POST", "/api/meal-logs/upload-url", "clientX", {
      date: DATE,
      mimeType: "image/jpeg",
      sizeBytes: 250_000,
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      mealId: "id-1",
      key: `tenants/tenantA/clients/clientX/meals/${DATE}/id-1/original.jpg`,
      expiresIn: 60,
    });
  });

  it("PDF ve diyetisyen isteği reddedilir", async () => {
    const { call } = setup();
    expect(
      (
        await call("POST", "/api/meal-logs/upload-url", "clientX", {
          date: DATE,
          mimeType: "application/pdf",
          sizeBytes: 10,
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call("POST", "/api/meal-logs/upload-url", "dietitianA", {
          date: DATE,
          mimeType: "image/jpeg",
          sizeBytes: 10,
        })
      ).status,
    ).toBe(403);
  });
});

describe("POST /api/meal-logs + atomik günlük özet", () => {
  it("katalogdan makro hesaplar, öğünü inceleme kuyruğuna ve SUMMARY'yi tek transaction'da yazar", async () => {
    const { call, mem } = setup();
    await publishPlan(call);
    const key = `tenants/tenantA/clients/clientX/meals/${DATE}/meal-1/original.jpg`;
    const res = await call(
      "POST",
      "/api/meal-logs",
      "clientX",
      breakfast({ mealId: "meal-1", imageKey: key }),
    );
    expect(res.status).toBe(201);
    const body = res.body as {
      meal: { totals: unknown; items: { name: string }[]; photoUrl: string };
      summary: Record<string, unknown>;
    };
    // Yulaf 40 g (156 kcal) + yumurta 100 g (143 kcal)
    expect(body.meal.totals).toEqual({ kcal: 299, protein: 19.4, carbs: 27.2, fat: 12.3, fiber: 4.2 });
    expect(body.meal.items.map((i) => i.name)).toEqual(["Yulaf Ezmesi (Çiğ)", "Yumurta (Bütün) (Çiğ)"]);
    expect(body.meal.photoUrl).toContain("X-Amz-Expires=900");
    expect(body.summary).toMatchObject({
      consumedKcal: 299,
      loggedMealsCount: 1,
      plannedMealsCount: 4,
      mealCompletionPct: 25,
    });

    expect(mem.getItem(`CLIENT#clientX#${DATE}`, "MEAL#BREAKFAST#meal-1")).toMatchObject({
      GSI1PK: "TENANT#tenantA#REVIEW#PENDING_REVIEW",
      reviewStatus: "PENDING_REVIEW",
    });
    expect(mem.getItem(`CLIENT#clientX#${DATE}`, "SUMMARY")).toMatchObject({
      GSI1PK: `TENANT#tenantA#DATE#${DATE}`,
      GSI1SK: "CLIENT#clientX",
      consumedKcal: 299,
      version: 1,
    });
    const tx = mem.commands.filter((c) => c.name === "TransactWriteCommand").at(-1)!;
    expect((tx.input.TransactItems as unknown[]).length).toBe(2);
  });

  it("aynı mealId ile güncelleme öğün tipini taşır ve özeti yeniden hesaplar", async () => {
    const { call, mem } = setup();
    await call("POST", "/api/meal-logs", "clientX", breakfast({ mealId: "meal-1" }));
    const res = await call("POST", "/api/meal-logs", "clientX", {
      ...breakfast({ mealId: "meal-1" }),
      mealType: "LUNCH",
      items: [{ foodId: "tavuk-gogsu-derisiz-cig", grams: 150 }],
    });
    expect(res.status).toBe(201);
    expect(mem.getItem(`CLIENT#clientX#${DATE}`, "MEAL#BREAKFAST#meal-1")).toBeUndefined();
    expect(mem.getItem(`CLIENT#clientX#${DATE}`, "MEAL#LUNCH#meal-1")).toBeDefined();
    expect(mem.getItem(`CLIENT#clientX#${DATE}`, "SUMMARY")).toMatchObject({ consumedKcal: 180, version: 2 });
  });

  it("başka danışanın fotoğraf anahtarı 403, eşleşmeyen öğün anahtarı 400", async () => {
    const { call } = setup();
    const foreign = `tenants/tenantA/clients/clientY/meals/${DATE}/m/original.jpg`;
    expect(
      (await call("POST", "/api/meal-logs", "clientX", breakfast({ mealId: "m", imageKey: foreign }))).status,
    ).toBe(403);
    const other = `tenants/tenantA/clients/clientX/meals/${DATE}/baska/original.jpg`;
    expect(
      (await call("POST", "/api/meal-logs", "clientX", breakfast({ mealId: "m", imageKey: other }))).status,
    ).toBe(400);
  });

  it("diyetisyen danışan adına öğün giremez (403); bilinmeyen besin 400", async () => {
    const { call } = setup();
    expect((await call("POST", "/api/meal-logs", "dietitianA", breakfast())).status).toBe(403);
    const res = await call("POST", "/api/meal-logs", "clientX", {
      ...breakfast(),
      items: [{ foodId: "yok", grams: 10 }],
    });
    expect(res.status).toBe(400);
  });

  it("eşzamanlı özet güncellemesi 409 DAY_CONFLICT", async () => {
    const { call, mem } = setup();
    mem.failNext = {
      command: "TransactWriteCommand",
      error: Object.assign(new Error("x"), {
        name: "TransactionCanceledException",
        CancellationReasons: [{ Code: "None" }, { Code: "ConditionalCheckFailed" }],
      }),
    };
    const res = await call("POST", "/api/meal-logs", "clientX", breakfast());
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ error: { code: "DAY_CONFLICT" } });
  });
});

describe("Su, uyku ve gün görünümü", () => {
  it("su ve uyku özetlere işlenir; gün görünümü toplamları döner", async () => {
    const { call } = setup();
    await call("POST", "/api/meal-logs", "clientX", breakfast());
    await call("POST", `/api/clients/clientX/days/${DATE}/water`, "clientX", { amountMl: 500 });
    await call("POST", `/api/clients/clientX/days/${DATE}/water`, "clientX", { amountMl: 250 });
    await call("PUT", `/api/clients/clientX/days/${DATE}/sleep`, "clientX", {
      durationHours: 7.5,
      quality: 4,
    });

    const res = await call("GET", `/api/clients/clientX/days/${DATE}`, "clientX");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      summary: {
        consumedKcal: 299,
        waterConsumedMl: 750,
        waterCompletionPct: 30,
        sleepDurationHours: 7.5,
        sleepQuality: 4,
      },
      sleep: { durationHours: 7.5, quality: 4 },
    });
    expect((res.body as { meals: unknown[] }).meals).toHaveLength(1);
  });

  it("uyku: kalitesiz süre güncellemesi mevcut kaliteyi korur, kaynak ve uyku hedefi döner", async () => {
    const { call } = setup();
    await call("PUT", `/api/clients/clientX/days/${DATE}/sleep`, "clientX", { durationHours: 6, quality: 4 });
    const upd = await call("PUT", `/api/clients/clientX/days/${DATE}/sleep`, "clientX", {
      durationHours: 6.5,
    });
    expect(upd.status).toBe(200);
    const res = await call("GET", `/api/clients/clientX/days/${DATE}`, "clientX");
    expect(res.body).toMatchObject({
      summary: { sleepDurationHours: 6.5, sleepQuality: 4, targetSleepHours: 7.5, sleepCompletionPct: 87 },
      sleep: { durationHours: 6.5, quality: 4, source: "MANUAL" },
    });

    await call("PUT", `/api/clients/clientX/days/${DATE}/sleep`, "clientX", {
      durationHours: 7.5,
      source: "HEALTH_SYNC",
    });
    const synced = await call("GET", `/api/clients/clientX/days/${DATE}`, "clientX");
    expect(synced.body).toMatchObject({
      summary: { sleepDurationHours: 7.5, sleepCompletionPct: 100 },
      sleep: { durationHours: 7.5, quality: 4, source: "HEALTH_SYNC" },
    });
  });

  it("uyku: kalite girilmemiş ilk kayıt null kaliteyle yazılır; Y danışanı X'e uyku yazamaz", async () => {
    const { call } = setup();
    await call("PUT", `/api/clients/clientX/days/${DATE}/sleep`, "clientX", { durationHours: 8 });
    const res = await call("GET", `/api/clients/clientX/days/${DATE}`, "clientX");
    expect(res.body).toMatchObject({ summary: { sleepQuality: null }, sleep: { quality: null } });
    expect(
      (await call("PUT", `/api/clients/clientX/days/${DATE}/sleep`, "clientY", { durationHours: 5 })).status,
    ).toBe(403);
  });

  it("kayıt yokken hedeflerle boş gün özeti döner", async () => {
    const { call } = setup();
    const res = await call("GET", `/api/clients/clientX/days/${DATE}`, "dietitianA");
    expect(res.body).toMatchObject({ summary: { consumedKcal: 0, targetKcal: 1800 }, meals: [] });
  });

  it("izolasyon: Y danışanı ve B diyetisyeni X'in gününü göremez, su ekleyemez", async () => {
    const { call } = setup();
    expect((await call("GET", `/api/clients/clientX/days/${DATE}`, "clientY")).status).toBe(403);
    expect((await call("GET", `/api/clients/clientX/days/${DATE}`, "dietitianB")).status).toBe(403);
    expect(
      (await call("POST", `/api/clients/clientX/days/${DATE}/water`, "clientY", { amountMl: 200 })).status,
    ).toBe(403);
    expect(
      (await call("POST", `/api/clients/clientX/days/${DATE}/water`, "dietitianA", { amountMl: 200 })).status,
    ).toBe(403);
  });
});

describe("İnceleme kuyruğu ve onay akışı", () => {
  it("diyetisyen kuyrukta danışan adı, fotoğraf ve gün özetiyle öğünü görür; B görmez", async () => {
    const { call } = setup();
    await call("POST", "/api/meal-logs", "clientX", breakfast({ mealId: "m1" }));
    const res = await call("GET", "/api/reviews/pending", "dietitianA");
    const items = (
      res.body as { items: { mealId: string; clientName: string; day: { consumedKcal: number } }[] }
    ).items;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ mealId: "m1", clientName: "Ali Demir", day: { consumedKcal: 299 } });
    const other = await call("GET", "/api/reviews/pending", "dietitianB");
    expect((other.body as { items: unknown[] }).items).toHaveLength(0);
    expect((await call("GET", "/api/reviews/pending", "clientX")).status).toBe(403);
  });

  it("Hızlı Onayla: yorumsuz REVIEWED olur ve kuyruktan düşer; tekrar çağrı yorumu günceller", async () => {
    const { call, mem } = setup();
    await call("POST", "/api/meal-logs", "clientX", breakfast({ mealId: "m1" }));
    const res = await call("POST", "/api/meal-logs/m1/review", "dietitianA", {
      clientId: "clientX",
      date: DATE,
    });
    expect(res.status).toBe(200);
    expect(mem.getItem(`CLIENT#clientX#${DATE}`, "MEAL#BREAKFAST#m1")).toMatchObject({
      reviewStatus: "REVIEWED",
      dietitianComment: null,
      GSI1PK: "TENANT#tenantA#REVIEW#REVIEWED",
      reviewedBy: "sub-dA",
    });
    const queue = await call("GET", "/api/reviews/pending", "dietitianA");
    expect((queue.body as { items: unknown[] }).items).toHaveLength(0);
    const again = await call("POST", "/api/meal-logs/m1/review", "dietitianA", {
      clientId: "clientX",
      date: DATE,
      comment: "Sonradan eklenen not 👏",
    });
    expect(again.status).toBe(200);
    expect(mem.getItem(`CLIENT#clientX#${DATE}`, "MEAL#BREAKFAST#m1")).toMatchObject({
      dietitianComment: "Sonradan eklenen not 👏",
    });
  });

  it("Yorumla ve Onayla yorumu kaydeder; danışan düzenlerse yeniden incelemeye düşer", async () => {
    const { call, mem } = setup();
    await call("POST", "/api/meal-logs", "clientX", breakfast({ mealId: "m1" }));
    await call("POST", "/api/meal-logs/m1/review", "dietitianA", {
      clientId: "clientX",
      date: DATE,
      comment: "Harika bir öğün!",
    });
    expect(mem.getItem(`CLIENT#clientX#${DATE}`, "MEAL#BREAKFAST#m1")).toMatchObject({
      dietitianComment: "Harika bir öğün!",
    });
    await call("POST", "/api/meal-logs", "clientX", breakfast({ mealId: "m1" }));
    expect(mem.getItem(`CLIENT#clientX#${DATE}`, "MEAL#BREAKFAST#m1")).toMatchObject({
      reviewStatus: "PENDING_REVIEW",
      dietitianComment: null,
    });
  });

  it("B diyetisyeni A'nın danışanının öğününü onaylayamaz; danışan onaylayamaz", async () => {
    const { call } = setup();
    await call("POST", "/api/meal-logs", "clientX", breakfast({ mealId: "m1" }));
    expect(
      (await call("POST", "/api/meal-logs/m1/review", "dietitianB", { clientId: "clientX", date: DATE }))
        .status,
    ).toBe(403);
    expect(
      (await call("POST", "/api/meal-logs/m1/review", "clientX", { clientId: "clientX", date: DATE })).status,
    ).toBe(403);
    expect(
      (await call("POST", "/api/meal-logs/yok/review", "dietitianA", { clientId: "clientX", date: DATE }))
        .status,
    ).toBe(404);
  });

  it("galeri son günlerin öğünlerini fotoğraf ve inceleme durumuyla listeler", async () => {
    const { call, app } = setup();
    await call("POST", "/api/meal-logs", "clientX", breakfast({ mealId: "m1" }));
    const res = await app.handle(
      request({ path: "/api/clients/clientX/meal-logs", query: { days: "3" }, headers: bearer("clientX") }),
    );
    expect(res.status).toBe(200);
    expect((res.body as { items: { mealId: string; reviewStatus: string }[] }).items).toEqual([
      expect.objectContaining({ mealId: "m1", reviewStatus: "PENDING_REVIEW" }),
    ]);
  });
});

describe("Günlük Hedefler senkronu (profil → aktif plan → gün özeti)", () => {
  const newTargets = { kcal: 2100, protein: 147, carbs: 228, fat: 55, waterMl: 3000 };

  it("hedef kaydı aktif planı ve bugünün özetini günceller; gün görünümü güncel hedefleri döner", async () => {
    const { call, mem } = setup();
    expect((await publishPlan(call)).status).toBe(201);
    await call("POST", "/api/meal-logs", "clientX", breakfast());
    await call("POST", `/api/clients/clientX/days/${DATE}/water`, "clientX", { amountMl: 750 });
    expect(mem.getItem(`CLIENT#clientX#${DATE}`, "SUMMARY")).toMatchObject({
      targetKcal: 1800,
      waterTargetMl: 2500,
    });

    const res = await call("PATCH", "/api/clients/clientX/targets", "dietitianA", {
      ...newTargets,
      sleepHours: 8,
      steps: 10000,
    });
    expect(res.status).toBe(200);

    const plan = await call("GET", "/api/clients/clientX/diet-plans/active", "clientX");
    expect(plan.body).toMatchObject({ dailyTargets: { ...newTargets, sleepHours: 8, steps: 10000 } });

    expect(mem.getItem(`CLIENT#clientX#${DATE}`, "SUMMARY")).toMatchObject({
      targetKcal: 2100,
      targetProtein: 147,
      targetCarbs: 228,
      targetFat: 55,
      waterTargetMl: 3000,
      waterCompletionPct: 25,
      plannedMealsCount: 4,
    });

    const day = await call("GET", `/api/clients/clientX/days/${DATE}`, "clientX");
    expect(day.body).toMatchObject({
      summary: {
        targetKcal: 2100,
        targetProtein: 147,
        targetCarbs: 228,
        targetFat: 55,
        waterTargetMl: 3000,
        targetSleepHours: 8,
        targetSteps: 10000,
      },
    });
  });

  it("saklı özet eski hedefte kalsa da gün görünümü profildeki güncel hedefi önceler", async () => {
    const { call, mem } = setup();
    await publishPlan(call);
    await call("POST", "/api/meal-logs", "clientX", breakfast());
    // Eski sürümden kalma durum: profil güncel, plan ve özet eski hedefte.
    const p = mem.getItem("TENANT#tenantA", "CLIENT#clientX") as Record<string, unknown>;
    mem.seed({ ...p, targets: { ...targets, ...newTargets } });
    const day = await call("GET", `/api/clients/clientX/days/${DATE}`, "clientX");
    expect(day.body).toMatchObject({
      summary: { targetKcal: 2100, targetProtein: 147, waterTargetMl: 3000 },
    });
  });
});
