import { describe, expect, it } from "vitest";
import { Db } from "../src/shared/db/dynamo.js";
import { MemoryDynamo } from "./fakes/memory-dynamo.js";
import { bearer, createTestApp, request } from "./helpers.js";

type Who = Parameters<typeof bearer>[0];

const tenant = (tenantId: string) => ({
  PK: `TENANT#${tenantId}`,
  SK: "PROFILE",
  entity: "TENANT",
  tenantId,
  name: `Dyt. ${tenantId}`,
  status: "ACTIVE",
  createdAt: "2026-11-01T08:00:00.000Z",
});
const note = (clientId: string, ts: string, id: string, readAt?: string) => ({
  PK: `CLIENT#${clientId}`,
  SK: `NOTIF#${ts}#${id}`,
  entity: "NOTIFICATION",
  tenantId: "tenantA",
  clientId,
  notificationId: id,
  type: "MEAL_REVIEWED",
  title: "Öğününüz incelendi",
  body: "Harika",
  createdAt: ts,
  ...(readAt ? { readAt } : {}),
});

function setup() {
  const mem = new MemoryDynamo().seed(
    tenant("tenantA"),
    tenant("tenantB"),
    note("clientX", "2026-12-04T08:00:00.000Z", "n1"),
    note("clientX", "2026-12-04T09:00:00.000Z", "n2"),
    note("clientX", "2026-12-03T09:00:00.000Z", "n0", "2026-12-03T10:00:00.000Z"),
    note("clientY", "2026-12-04T09:00:00.000Z", "n3"),
  );
  const { app } = createTestApp(undefined, { db: new Db(mem.client, "nutfeat-test") });
  const call = (method: string, path: string, who: Who, body?: unknown) =>
    app.handle(
      request({
        method,
        path,
        headers: { ...bearer(who), ...(body !== undefined ? { "content-type": "application/json" } : {}) },
        rawBody: body === undefined ? null : JSON.stringify(body),
      }),
    );
  return { mem, call };
}

describe("Diyetisyen bildirim zili (görüldü)", () => {
  it("zil açılınca görüldü zamanı kiracı profiline kalıcı yazılır ve /api/me ile döner", async () => {
    const { call } = setup();
    const before = await call("GET", "/api/me", "dietitianA");
    expect((before.body as { notificationsSeenAt: string | null }).notificationsSeenAt).toBeNull();
    const res = await call("POST", "/api/me/notifications/seen", "dietitianA", {});
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ seenAt: "2026-12-05T10:00:00.000Z" });
    const after = await call("GET", "/api/me", "dietitianA");
    expect((after.body as { notificationsSeenAt: string }).notificationsSeenAt).toBe(
      "2026-12-05T10:00:00.000Z",
    );
  });

  it("izolasyon: yalnızca JWT'deki kiracı güncellenir; danışan bu uca erişemez", async () => {
    const { call } = setup();
    await call("POST", "/api/me/notifications/seen", "dietitianA", { tenantId: "tenantB" });
    const b = await call("GET", "/api/me", "dietitianB");
    expect((b.body as { notificationsSeenAt: string | null }).notificationsSeenAt).toBeNull();
    expect((await call("POST", "/api/me/notifications/seen", "clientX", {})).status).toBe(403);
  });
});

describe("Danışan bildirim merkezi (okundu)", () => {
  it("okunmamış sayaç readAt'e göre süzülür; tümünü okundu işaretlemek sayacı kalıcı 0'lar", async () => {
    const { call } = setup();
    const first = await call("GET", "/api/me/notifications", "clientX");
    expect((first.body as { unreadCount: number }).unreadCount).toBe(2);
    const read = await call("POST", "/api/me/notifications/read", "clientX", {});
    expect(read.body).toEqual({ updated: 2 });
    const again = await call("GET", "/api/me/notifications", "clientX");
    const body = again.body as { unreadCount: number; items: { readAt?: string }[] };
    expect(body.unreadCount).toBe(0);
    expect(body.items.every((n) => !!n.readAt)).toBe(true);
    // Başka danışanın bildirimleri etkilenmez.
    const y = await call("GET", "/api/me/notifications", "clientY");
    expect((y.body as { unreadCount: number }).unreadCount).toBe(1);
  });

  it("diyetisyen danışan bildirim uçlarını kullanamaz", async () => {
    const { call } = setup();
    expect((await call("POST", "/api/me/notifications/read", "dietitianA", {})).status).toBe(403);
  });
});
