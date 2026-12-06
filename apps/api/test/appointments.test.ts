import { describe, expect, it } from "vitest";
import { Db } from "../src/shared/db/dynamo.js";
import type { PushMessage } from "../src/shared/push/expo.js";
import { MemoryDynamo } from "./fakes/memory-dynamo.js";
import { bearer, createTestApp, request, sequentialIds } from "./helpers.js";

const prefs = {
  mealReminders: true,
  waterReminders: true,
  supplementReminders: true,
  progressPhotoReminders: true,
  dietitianComments: true,
};
const profile = (tenantId: string, clientId: string, fullName: string, phone?: string) => ({
  PK: `TENANT#${tenantId}`,
  SK: `CLIENT#${clientId}`,
  clientId,
  tenantId,
  fullName,
  email: `${clientId}@example.com`,
  ...(phone ? { phone } : {}),
  targets: { kcal: 1800, protein: 110, carbs: 180, fat: 60, waterMl: 2500 },
  notificationPrefs: prefs,
  status: "ACTIVE",
  createdAt: "2026-12-01T08:00:00.000Z",
  updatedAt: "2026-12-01T08:00:00.000Z",
});

type Who = Parameters<typeof bearer>[0];

// Test saati: 2026-12-05T10:00:00Z (helpers).
function setup() {
  const mem = new MemoryDynamo().seed(
    profile("tenantA", "clientX", "Ali Demir", "0532 123 45 67"),
    profile("tenantA", "clientY", "Zeynep Kaya"),
    profile("tenantB", "clientZ", "Mert Can"),
  );
  const pushed: PushMessage[] = [];
  const { app } = createTestApp(undefined, {
    db: new Db(mem.client, "nutfeat-test"),
    newId: sequentialIds("appt"),
    push: { send: async (m) => void pushed.push(...m) },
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
  return { mem, call, pushed };
}

const online = {
  scheduledAt: "2026-12-08T14:30:00+03:00",
  type: "ONLINE",
  meetingUrl: "https://meet.example.com/abc",
  location: "kullanılmamalı",
  notes: "Tahlil sonuçlarını getirin",
};

describe("randevular", () => {
  it("diyetisyen randevu oluşturur; UTC saklanır, varsayılan süre 30 dk, danışana bildirim düşer", async () => {
    const { call, pushed } = setup();
    const res = await call("POST", "/api/clients/clientX/appointments", "dietitianA", online);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      appointmentId: "appt-1",
      tenantId: "tenantA",
      clientId: "clientX",
      dietitianId: "sub-dA",
      scheduledAt: "2026-12-08T11:30:00.000Z",
      durationMinutes: 30,
      status: "SCHEDULED",
      meetingUrl: "https://meet.example.com/abc",
    });
    expect(res.body).not.toHaveProperty("location");

    const notes = (await call("GET", "/api/me/notifications", "clientX")).body as {
      items: { type: string; title: string; body: string }[];
    };
    expect(notes.items[0]).toMatchObject({ type: "APPOINTMENT", title: "Yeni randevunuz oluşturuldu" });
    expect(notes.items[0]?.body).toContain("14:30");
    expect(notes.items[0]?.body).toContain("Online");
    expect(pushed).toHaveLength(0); // push token kayıtlı değil
  });

  it("danışan kendi randevularını ve sonraki randevuyu görür; başkasınınkini göremez", async () => {
    const { call } = setup();
    await call("POST", "/api/clients/clientX/appointments", "dietitianA", {
      scheduledAt: "2026-12-12T09:00:00.000Z",
      type: "IN_PERSON",
      location: "Klinik, Kadıköy",
    });
    await call("POST", "/api/clients/clientX/appointments", "dietitianA", online);
    await call("POST", "/api/clients/clientX/appointments", "dietitianA", {
      scheduledAt: "2026-12-01T09:00:00.000Z",
      type: "IN_PERSON",
    });

    const mine = await call("GET", "/api/clients/clientX/appointments", "clientX");
    expect(mine.status).toBe(200);
    const body = mine.body as { items: { scheduledAt: string }[]; next: { appointmentId: string } | null };
    expect(body.items.map((a) => a.scheduledAt)).toEqual([
      "2026-12-01T09:00:00.000Z",
      "2026-12-08T11:30:00.000Z",
      "2026-12-12T09:00:00.000Z",
    ]);
    expect(body.next?.appointmentId).toBe("appt-2");

    expect((await call("GET", "/api/clients/clientX/appointments", "clientY")).status).toBe(403);
    expect((await call("GET", "/api/clients/clientX/appointments", "dietitianB")).status).toBe(403);
  });

  it("danışan randevu oluşturamaz/değiştiremez; başka kiracı danışanına randevu açılamaz", async () => {
    const { call } = setup();
    expect((await call("POST", "/api/clients/clientX/appointments", "clientX", online)).status).toBe(403);
    expect((await call("POST", "/api/clients/clientZ/appointments", "dietitianA", online)).status).toBe(403);
    await call("POST", "/api/clients/clientX/appointments", "dietitianA", online);
    expect(
      (await call("PATCH", "/api/clients/clientX/appointments/appt-1", "clientX", { status: "CANCELLED" }))
        .status,
    ).toBe(403);
    expect(
      (await call("PATCH", "/api/clients/clientX/appointments/appt-1", "dietitianB", { status: "CANCELLED" }))
        .status,
    ).toBe(403);
  });

  it("geçersiz girdiyi reddeder (https olmayan link, tarihsiz)", async () => {
    const { call } = setup();
    const bad = await call("POST", "/api/clients/clientX/appointments", "dietitianA", {
      ...online,
      meetingUrl: "javascript:alert(1)",
    });
    expect(bad.status).toBe(400);
    expect(
      (await call("POST", "/api/clients/clientX/appointments", "dietitianA", { type: "ONLINE" })).status,
    ).toBe(400);
  });

  it("takvim: kiracı randevularını tarih aralığında, danışan adı ve telefonuyla listeler", async () => {
    const { call } = setup();
    await call("POST", "/api/clients/clientX/appointments", "dietitianA", online);
    await call("POST", "/api/clients/clientY/appointments", "dietitianA", {
      scheduledAt: "2026-12-06T07:00:00.000Z",
      type: "IN_PERSON",
    });
    await call("POST", "/api/clients/clientX/appointments", "dietitianA", {
      scheduledAt: "2027-02-01T07:00:00.000Z",
      type: "IN_PERSON",
    });

    const res = await call("GET", "/api/appointments", "dietitianA");
    expect(res.status).toBe(200);
    const items = (
      res.body as { items: { clientName: string; clientPhone: string | null; scheduledAt: string }[] }
    ).items;
    expect(items.map((a) => a.clientName)).toEqual(["Zeynep Kaya", "Ali Demir"]);
    expect(items[1]?.clientPhone).toBe("0532 123 45 67");

    const ranged = await call("GET", "/api/appointments", "dietitianA", undefined, {
      from: "2027-01-01T00:00:00.000Z",
      to: "2027-03-01T00:00:00.000Z",
    });
    expect((ranged.body as { items: unknown[] }).items).toHaveLength(1);

    // Başka kiracı aynı takvimi göremez; danışan takvim ucuna erişemez.
    expect(
      ((await call("GET", "/api/appointments", "dietitianB")).body as { items: unknown[] }).items,
    ).toEqual([]);
    expect((await call("GET", "/api/appointments", "clientX")).status).toBe(403);
    expect(
      (
        await call("GET", "/api/appointments", "dietitianA", undefined, {
          from: "2026-01-01T00:00:00.000Z",
          to: "2026-12-31T00:00:00.000Z",
        })
      ).status,
    ).toBe(400);
  });

  it("tarih güncelleme GSI1 sıralamasını değiştirir ve danışanı bilgilendirir; iptal bildirimi gider", async () => {
    const { call, mem } = setup();
    await call("POST", "/api/clients/clientX/appointments", "dietitianA", online);
    const moved = await call("PATCH", "/api/clients/clientX/appointments/appt-1", "dietitianA", {
      scheduledAt: "2026-12-09T10:00:00.000Z",
      durationMinutes: 45,
      notes: null,
    });
    expect(moved.status).toBe(200);
    expect(moved.body).toMatchObject({ scheduledAt: "2026-12-09T10:00:00.000Z", durationMinutes: 45 });
    expect(moved.body).not.toHaveProperty("notes");
    const stored = mem.getItem("CLIENT#clientX", "APPT#appt-1");
    expect(stored?.GSI1SK).toBe("2026-12-09T10:00:00.000Z#clientX#appt-1");

    const toInPerson = await call("PATCH", "/api/clients/clientX/appointments/appt-1", "dietitianA", {
      type: "IN_PERSON",
      location: "Klinik",
    });
    expect(toInPerson.body).toMatchObject({ type: "IN_PERSON", location: "Klinik" });
    expect(toInPerson.body).not.toHaveProperty("meetingUrl");

    const cancelled = await call("PATCH", "/api/clients/clientX/appointments/appt-1", "dietitianA", {
      status: "CANCELLED",
    });
    expect(cancelled.body).toMatchObject({ status: "CANCELLED" });

    const titles = (
      (await call("GET", "/api/me/notifications", "clientX")).body as { items: { title: string }[] }
    ).items.map((n) => n.title);
    expect(titles).toEqual(
      expect.arrayContaining([
        "Yeni randevunuz oluşturuldu",
        "Randevunuz güncellendi",
        "Randevunuz iptal edildi",
      ]),
    );
    expect(titles).toHaveLength(3);

    const next = (await call("GET", "/api/clients/clientX/appointments", "clientX")).body as {
      next: unknown;
    };
    expect(next.next).toBeNull();
    expect(
      (await call("PATCH", "/api/clients/clientX/appointments/nope", "dietitianA", { status: "COMPLETED" }))
        .status,
    ).toBe(404);
  });
});
