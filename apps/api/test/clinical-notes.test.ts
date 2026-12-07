import { describe, expect, it } from "vitest";
import { Db } from "../src/shared/db/dynamo.js";
import { MemoryDynamo } from "./fakes/memory-dynamo.js";
import { bearer, createTestApp, request, sequentialIds } from "./helpers.js";

const profile = (tenantId: string, clientId: string) => ({
  PK: `TENANT#${tenantId}`,
  SK: `CLIENT#${clientId}`,
  clientId,
  tenantId,
  fullName: clientId,
  email: `${clientId}@example.com`,
  targets: { kcal: 1800, protein: 110, carbs: 180, fat: 60, waterMl: 2500 },
  notificationPrefs: {
    mealReminders: true,
    waterReminders: true,
    supplementReminders: true,
    progressPhotoReminders: true,
    dietitianComments: true,
  },
  status: "ACTIVE",
  createdAt: "2026-12-01T08:00:00.000Z",
  updatedAt: "2026-12-01T08:00:00.000Z",
});

type Who = Parameters<typeof bearer>[0];

function setup() {
  const mem = new MemoryDynamo().seed(profile("tenantA", "clientX"), profile("tenantB", "clientZ"));
  let tick = 0;
  const { app } = createTestApp(undefined, {
    db: new Db(mem.client, "nutfeat-test"),
    newId: sequentialIds("note"),
    now: () => new Date(Date.UTC(2026, 11, 7, 9, tick++)),
  });
  const call = (method: string, path: string, who: Who, body?: unknown, query: Record<string, string> = {}) =>
    app.handle(
      request({
        method,
        path,
        query,
        headers: { ...bearer(who), ...(body !== undefined ? { "content-type": "application/json" } : {}) },
        rawBody: body === undefined ? null : JSON.stringify(body),
      }),
    );
  return { mem, call };
}

describe("klinik notlar", () => {
  it("diyetisyen not ekler; liste en yeniden eskiye sayfalıdır, kiracı JWT'den gelir", async () => {
    const { call, mem } = setup();
    const res = await call("POST", "/api/clients/clientX/clinical-notes", "dietitianA", {
      text: "  Seans 1: kahvaltı atlanıyor.  ",
      tenantId: "tenantB",
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: "note-1",
      tenantId: "tenantA",
      clientId: "clientX",
      authorSub: "sub-dA",
      text: "Seans 1: kahvaltı atlanıyor.",
    });
    expect(mem.getItem("CLIENT#clientX", "CNOTE#2026-12-07T09:00:00.000Z#note-1")).toMatchObject({
      entity: "CLINICAL_NOTE",
    });
    await call("POST", "/api/clients/clientX/clinical-notes", "dietitianA", { text: "Seans 2" });

    const first = await call("GET", "/api/clients/clientX/clinical-notes", "dietitianA", undefined, {
      limit: "1",
    });
    const page = first.body as { items: { text: string }[]; nextCursor: string | null };
    expect(page.items.map((n) => n.text)).toEqual(["Seans 2"]);
    expect(page.nextCursor).toBeTruthy();
  });

  it("danışan, başka kiracının diyetisyeni ve boş not reddedilir", async () => {
    const { call } = setup();
    expect((await call("GET", "/api/clients/clientX/clinical-notes", "clientX")).status).toBe(403);
    expect((await call("POST", "/api/clients/clientX/clinical-notes", "clientX", { text: "x" })).status).toBe(
      403,
    );
    expect((await call("GET", "/api/clients/clientX/clinical-notes", "dietitianB")).status).toBe(403);
    expect(
      (await call("POST", "/api/clients/clientZ/clinical-notes", "dietitianA", { text: "x" })).status,
    ).toBe(403);
    expect(
      (await call("POST", "/api/clients/clientX/clinical-notes", "dietitianA", { text: "   " })).status,
    ).toBe(400);
  });
});
