import { describe, expect, it } from "vitest";
import { Db } from "../src/shared/db/dynamo.js";
import { MemoryDynamo } from "./fakes/memory-dynamo.js";
import { bearer, createTestApp, request } from "./helpers.js";

const targets = { kcal: 1800, protein: 110, carbs: 180, fat: 60, waterMl: 2500 };
const prefs = {
  mealReminders: true,
  waterReminders: true,
  supplementReminders: true,
  progressPhotoReminders: true,
  dietitianComments: true,
};

const client = (tenantId: string, clientId: string, status = "ACTIVE") => ({
  PK: `TENANT#${tenantId}`,
  SK: `CLIENT#${clientId}`,
  clientId,
  tenantId,
  fullName: `Danışan ${clientId}`,
  email: `${clientId}@example.com`,
  targets,
  notificationPrefs: prefs,
  status,
  createdAt: "2026-12-01T08:00:00.000Z",
  updatedAt: "2026-12-01T08:00:00.000Z",
});

const summary = (tenantId: string, clientId: string, adherencePct: number) => ({
  PK: `CLIENT#${clientId}#2026-12-05`,
  SK: "SUMMARY",
  GSI1PK: `TENANT#${tenantId}#DATE#2026-12-05`,
  GSI1SK: `CLIENT#${clientId}`,
  clientId,
  adherencePct,
  consumedKcal: 1500,
  targetKcal: 1800,
  loggedMealsCount: 3,
  plannedMealsCount: 5,
  waterConsumedMl: 1500,
  waterTargetMl: 2500,
  waterCompletionPct: 60,
  sleepDurationHours: null,
  sleepQuality: null,
  supplementsTakenCount: 0,
  supplementsPlannedCount: 0,
});

const pendingMeal = (tenantId: string, clientId: string, id: string) => ({
  PK: `CLIENT#${clientId}#2026-12-05`,
  SK: `MEAL#LUNCH#${id}`,
  GSI1PK: `TENANT#${tenantId}#REVIEW#PENDING_REVIEW`,
  GSI1SK: `2026-12-05#2026-12-05T12:00:00.000Z`,
});

function setup() {
  const mem = new MemoryDynamo().seed(
    client("tenantA", "clientX"),
    client("tenantA", "clientY"),
    client("tenantA", "clientOld", "DISABLED"),
    client("tenantB", "clientZ"),
    summary("tenantA", "clientX", 90),
    summary("tenantA", "clientY", 77),
    summary("tenantB", "clientZ", 10),
    pendingMeal("tenantA", "clientX", "m1"),
    pendingMeal("tenantA", "clientY", "m2"),
    pendingMeal("tenantB", "clientZ", "m3"),
  );
  const { app } = createTestApp(undefined, { db: new Db(mem.client, "nutfeat-test") });
  return { app, mem };
}

describe("GET /api/dashboard/overview", () => {
  it("kiracının KPI'larını ve danışan bazlı uyum listesini döner", async () => {
    const { app } = setup();
    const res = await app.handle(request({ path: "/api/dashboard/overview", headers: bearer("dietitianA") }));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      date: "2026-12-05",
      activeClientsCount: 2,
      pendingMealsCount: 2,
      avgDailyAdherencePct: 84,
    });
    const rows = (res.body as { clients: { clientId: string }[] }).clients;
    expect(rows.map((r) => r.clientId)).toEqual(["clientX", "clientY"]);
  });

  it("B diyetisyeni yalnızca kendi verisini görür", async () => {
    const { app } = setup();
    const res = await app.handle(request({ path: "/api/dashboard/overview", headers: bearer("dietitianB") }));
    expect(res.body).toMatchObject({ activeClientsCount: 1, pendingMealsCount: 1, avgDailyAdherencePct: 10 });
  });

  it("danışan dashboard'a erişemez (403)", async () => {
    const { app } = setup();
    expect(
      (await app.handle(request({ path: "/api/dashboard/overview", headers: bearer("clientX") }))).status,
    ).toBe(403);
  });
});

describe("POST /api/me/kvkk-consent", () => {
  const consent = (who: Parameters<typeof bearer>[0], body: unknown) =>
    request({
      method: "POST",
      path: "/api/me/kvkk-consent",
      headers: { ...bearer(who), "content-type": "application/json" },
      rawBody: JSON.stringify(body),
    });

  it("danışanın kendi kaydına sürümlü onay yazar ve ACTIVE yapar", async () => {
    const { app, mem } = setup();
    mem.seed(client("tenantA", "clientX", "INVITED"));
    const res = await app.handle(
      consent("clientX", { disclosureVersion: "1.0", explicitConsentVersion: "1.0", accepted: true }),
    );
    expect(res.status).toBe(200);
    expect(mem.getItem("TENANT#tenantA", "CLIENT#clientX")).toMatchObject({
      kvkkAcceptedAt: "2026-12-05T10:00:00.000Z",
      kvkkDisclosureVersion: "1.0",
      status: "ACTIVE",
    });
  });

  it("accepted=true olmadan reddedilir; diyetisyen çağıramaz", async () => {
    const { app } = setup();
    expect(
      (
        await app.handle(
          consent("clientX", { disclosureVersion: "1", explicitConsentVersion: "1", accepted: false }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await app.handle(
          consent("dietitianA", { disclosureVersion: "1", explicitConsentVersion: "1", accepted: true }),
        )
      ).status,
    ).toBe(403);
  });
});
