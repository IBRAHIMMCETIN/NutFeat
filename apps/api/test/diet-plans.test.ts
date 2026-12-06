import { describe, expect, it } from "vitest";
import { Db } from "../src/shared/db/dynamo.js";
import { MemoryDynamo } from "./fakes/memory-dynamo.js";
import { bearer, createTestApp, request, sequentialIds } from "./helpers.js";

const dailyTargets = { kcal: 1800, protein: 110, carbs: 180, fat: 60, waterMl: 2500 };

const planBody = (title: string, startDate: string) => ({
  title,
  startDate,
  dailyTargets,
  meals: [
    { type: "DINNER", scheduledTime: "19:30", targetKcal: 550, items: [{ name: "Levrek", grams: 180 }] },
    { type: "BREAKFAST", scheduledTime: "08:30", targetKcal: 450, items: [{ name: "Yumurta", grams: 100 }] },
    { type: "LUNCH", scheduledTime: "13:00", targetKcal: 600, items: [] },
    { type: "SNACK_2", scheduledTime: "16:30", targetKcal: 200, items: [], note: "Ceviz + elma" },
  ],
});

const profile = (tenantId: string, clientId: string) => ({
  PK: `TENANT#${tenantId}`,
  SK: `CLIENT#${clientId}`,
  clientId,
  tenantId,
});

function setup() {
  const mem = new MemoryDynamo().seed(
    profile("tenantA", "clientX"),
    profile("tenantA", "clientY"),
    profile("tenantB", "clientZ"),
  );
  const { app } = createTestApp(undefined, {
    db: new Db(mem.client, "nutfeat-test"),
    newId: sequentialIds("plan"),
  });
  return { app, mem };
}

const publish = (clientId: string, body: unknown, who: Parameters<typeof bearer>[0]) =>
  request({
    method: "POST",
    path: `/api/clients/${clientId}/diet-plans`,
    headers: { ...bearer(who), "content-type": "application/json" },
    rawBody: JSON.stringify(body),
  });

const getActive = (clientId: string, who: Parameters<typeof bearer>[0]) =>
  request({ path: `/api/clients/${clientId}/diet-plans/active`, headers: bearer(who) });

describe("POST /api/clients/:clientId/diet-plans", () => {
  it("ilk planı ACTIVE olarak yayınlar, öğünleri saate göre sıralar ve işaretçi oluşturur", async () => {
    const { app, mem } = setup();
    const res = await app.handle(publish("clientX", planBody("Aralık Planı", "2026-12-01"), "dietitianA"));
    expect(res.status).toBe(201);
    const { plan, archivedPlanId } = res.body as {
      plan: {
        planId: string;
        status: string;
        tenantId: string;
        meals: { type: string; scheduledTime: string; targetKcal: number }[];
      };
      archivedPlanId: string | null;
    };
    expect(archivedPlanId).toBeNull();
    expect(plan).toMatchObject({ planId: "plan-1", status: "ACTIVE", tenantId: "tenantA" });
    expect(plan.meals.map((m) => [m.type, m.scheduledTime, m.targetKcal])).toEqual([
      ["BREAKFAST", "08:30", 450],
      ["LUNCH", "13:00", 600],
      ["SNACK_2", "16:30", 200],
      ["DINNER", "19:30", 550],
    ]);
    expect(mem.getItem("CLIENT#clientX", "PLAN#2026-12-01#plan-1")).toMatchObject({
      GSI1PK: "TENANT#tenantA#PLANS",
      GSI1SK: "CLIENT#clientX#ACTIVE",
      createdBy: "sub-dA",
    });
    expect(mem.getItem("CLIENT#clientX", "ACTIVE_PLAN")).toMatchObject({ planId: "plan-1", version: 1 });
  });

  it("yeni plan önceki ACTIVE planı tek transaction'da ARCHIVED yapar", async () => {
    const { app, mem } = setup();
    await app.handle(publish("clientX", planBody("Aralık", "2026-12-01"), "dietitianA"));
    const res = await app.handle(publish("clientX", planBody("Ocak", "2027-01-01"), "dietitianA"));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ archivedPlanId: "plan-1" });

    expect(mem.getItem("CLIENT#clientX", "PLAN#2026-12-01#plan-1")).toMatchObject({
      status: "ARCHIVED",
      GSI1SK: "CLIENT#clientX#ARCHIVED",
      archivedAt: "2026-12-05T10:00:00.000Z",
    });
    expect(mem.getItem("CLIENT#clientX", "PLAN#2027-01-01#plan-2")).toMatchObject({ status: "ACTIVE" });
    expect(mem.getItem("CLIENT#clientX", "ACTIVE_PLAN")).toMatchObject({ planId: "plan-2", version: 2 });

    const transactions = mem.commands.filter((c) => c.name === "TransactWriteCommand");
    expect(transactions).toHaveLength(2);
    // yeni plan + eski planı arşivle + işaretçi + danışan profil hedefleri
    expect((transactions[1]?.input.TransactItems as unknown[]).length).toBe(4);
    expect(mem.getItem("TENANT#tenantA", "CLIENT#clientX")).toMatchObject({ targets: dailyTargets });
  });

  it("eşzamanlı yayın çakışması 409 PLAN_CONFLICT döner ve yarım durum oluşmaz", async () => {
    const { app, mem } = setup();
    await app.handle(publish("clientX", planBody("Aralık", "2026-12-01"), "dietitianA"));
    mem.failNext = {
      command: "TransactWriteCommand",
      error: Object.assign(new Error("cancelled"), {
        name: "TransactionCanceledException",
        CancellationReasons: [{ Code: "None" }, { Code: "None" }, { Code: "ConditionalCheckFailed" }],
      }),
    };
    const res = await app.handle(publish("clientX", planBody("Ocak", "2027-01-01"), "dietitianA"));
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ error: { code: "PLAN_CONFLICT" } });
    expect(mem.getItem("CLIENT#clientX", "PLAN#2026-12-01#plan-1")).toMatchObject({ status: "ACTIVE" });
    expect(mem.getItem("CLIENT#clientX", "ACTIVE_PLAN")).toMatchObject({ planId: "plan-1", version: 1 });
  });

  it("işaretçi sürümü değişmişse transaction koşulu reddeder", async () => {
    const { app, mem } = setup();
    await app.handle(publish("clientX", planBody("Aralık", "2026-12-01"), "dietitianA"));
    // Okuma ile yazma arasında başka bir yayın işaretçiyi ilerletmiş gibi.
    const pointer = mem.getItem("CLIENT#clientX", "ACTIVE_PLAN")!;
    const originalGet = mem.client.send;
    let bumped = false;
    const db = new Db(
      {
        send: async (cmd: unknown) => {
          const result = await originalGet(cmd as never);
          if (!bumped && (cmd as { constructor: { name: string } }).constructor.name === "GetCommand") {
            bumped = true;
            mem.seed({ ...pointer, version: 7 });
          }
          return result;
        },
      } as never,
      "nutfeat-test",
    );
    // Guard'ın kendi Get çağrısını atlamak için repository'yi doğrudan kullan.
    const { DietPlansRepository, newDietPlan } =
      await import("../src/modules/diet-plans/diet-plans.repository.js");
    const plan = newDietPlan(
      planBody("Ocak", "2027-01-01") as never,
      { tenantId: "tenantA", clientId: "clientX", planId: "plan-x" },
      "2026-12-05T10:00:00.000Z",
    );
    await expect(
      new DietPlansRepository(db).publish(plan, "sub-dA", "2026-12-05T10:00:00.000Z"),
    ).rejects.toMatchObject({
      name: "TransactionCanceledException",
    });
    expect(mem.getItem("CLIENT#clientX", "PLAN#2027-01-01#plan-x")).toBeUndefined();
  });

  it("A diyetisyeni B'nin danışanına plan yayınlayamaz (403)", async () => {
    const { app, mem } = setup();
    const res = await app.handle(publish("clientZ", planBody("X", "2026-12-01"), "dietitianA"));
    expect(res.status).toBe(403);
    expect(mem.all().some((i) => String(i.PK) === "CLIENT#clientZ")).toBe(false);
  });

  it("danışan plan yayınlayamaz (403); aynı öğün tipi tekrar ederse 400", async () => {
    const { app } = setup();
    expect((await app.handle(publish("clientX", planBody("X", "2026-12-01"), "clientX"))).status).toBe(403);
    const dup = planBody("X", "2026-12-01");
    dup.meals.push({ type: "LUNCH", scheduledTime: "14:00", targetKcal: 100, items: [] });
    expect((await app.handle(publish("clientX", dup, "dietitianA"))).status).toBe(400);
  });
});

describe("GET /api/clients/:clientId/diet-plans/active", () => {
  it("diyetisyen ve danışanın kendisi aktif planı görür", async () => {
    const { app } = setup();
    await app.handle(publish("clientX", planBody("Aralık", "2026-12-01"), "dietitianA"));
    await app.handle(publish("clientX", planBody("Ocak", "2027-01-01"), "dietitianA"));

    for (const who of ["dietitianA", "clientX"] as const) {
      const res = await app.handle(getActive("clientX", who));
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ planId: "plan-2", title: "Ocak", status: "ACTIVE" });
      expect(res.body).not.toHaveProperty("PK");
    }
  });

  it("Y danışanı X'in planını göremez; B diyetisyeni göremez (403)", async () => {
    const { app } = setup();
    await app.handle(publish("clientX", planBody("Aralık", "2026-12-01"), "dietitianA"));
    expect((await app.handle(getActive("clientX", "clientY"))).status).toBe(403);
    expect((await app.handle(getActive("clientX", "dietitianB"))).status).toBe(403);
    expect((await app.handle(getActive("clientX", "admin"))).status).toBe(403);
  });

  it("aktif plan yoksa 404 NO_ACTIVE_PLAN", async () => {
    const { app } = setup();
    const res = await app.handle(getActive("clientY", "dietitianA"));
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: { code: "NO_ACTIVE_PLAN" } });
  });
});
