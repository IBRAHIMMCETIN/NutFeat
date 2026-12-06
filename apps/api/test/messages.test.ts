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
const profile = (tenantId: string, clientId: string, fullName: string) => ({
  PK: `TENANT#${tenantId}`,
  SK: `CLIENT#${clientId}`,
  clientId,
  tenantId,
  fullName,
  email: `${clientId}@example.com`,
  targets: { kcal: 1800, protein: 110, carbs: 180, fat: 60, waterMl: 2500 },
  notificationPrefs: prefs,
  status: "ACTIVE",
  createdAt: "2026-12-01T08:00:00.000Z",
  updatedAt: "2026-12-01T08:00:00.000Z",
});

type Who = Parameters<typeof bearer>[0];

interface MessageBody {
  id: string;
  senderRole: string;
  text: string;
  dietitianId: string;
  createdAt: string;
  readAt?: string;
}

function setup() {
  const mem = new MemoryDynamo().seed(
    { PK: "TENANT#tenantA", SK: "PROFILE", tenantId: "tenantA", cognitoSub: "sub-dA" },
    profile("tenantA", "clientX", "Ali Demir"),
    profile("tenantA", "clientY", "Zeynep Kaya"),
    profile("tenantB", "clientZ", "Mert Can"),
  );
  const pushed: PushMessage[] = [];
  // Her çağrıda bir dakika ilerleyen saat: mesajlar kesin sıralı olur.
  let tick = 0;
  const { app } = createTestApp(undefined, {
    db: new Db(mem.client, "nutfeat-test"),
    newId: sequentialIds("msg"),
    now: () => new Date(Date.UTC(2026, 11, 5, 10, tick++)),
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

describe("mesajlaşma", () => {
  it("danışan yazar → diyetisyenin okunmamış sayacı artar; rol JWT'den gelir, gövdedeki rol yok sayılır", async () => {
    const { call, mem } = setup();
    const res = await call("POST", "/api/clients/clientX/messages", "clientX", {
      text: "  Merhaba, kahvaltıda yumurta yerine ne yiyebilirim?  ",
      senderRole: "DIETITIAN",
      tenantId: "tenantB",
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: "msg-1",
      tenantId: "tenantA",
      clientId: "clientX",
      dietitianId: "sub-dA",
      senderRole: "CLIENT",
      text: "Merhaba, kahvaltıda yumurta yerine ne yiyebilirim?",
    });
    await call("POST", "/api/clients/clientX/messages", "clientX", { text: "Bir de su hedefi?" });

    const thread = mem.getItem("CLIENT#clientX", "MSG_THREAD");
    expect(thread).toMatchObject({
      tenantId: "tenantA",
      unreadByDietitian: 2,
      unreadByClient: 0,
      lastSenderRole: "CLIENT",
      lastMessageText: "Bir de su hedefi?",
      GSI1PK: "TENANT#tenantA#MSG_THREADS",
    });

    const threads = await call("GET", "/api/messages/threads", "dietitianA");
    expect(threads.status).toBe(200);
    expect(threads.body).toMatchObject({
      totalUnread: 2,
      items: [{ clientId: "clientX", clientName: "Ali Demir", unreadByDietitian: 2 }],
    });
  });

  it("liste en yeniden eskiye sayfalıdır; okundu işaretlenince readAt türetilir ve sayaç sıfırlanır", async () => {
    const { call } = setup();
    await call("POST", "/api/clients/clientX/messages", "clientX", { text: "1" });
    await call("POST", "/api/clients/clientX/messages", "clientX", { text: "2" });
    await call("POST", "/api/clients/clientX/messages", "clientX", { text: "3" });

    const first = await call("GET", "/api/clients/clientX/messages", "dietitianA", undefined, { limit: "2" });
    const page1 = first.body as { items: MessageBody[]; nextCursor: string | null; unread: number };
    expect(page1.items.map((m) => m.text)).toEqual(["3", "2"]);
    expect(page1.unread).toBe(3);
    expect(page1.items.every((m) => m.readAt === undefined)).toBe(true);
    expect(page1.nextCursor).toBeTruthy();
    const page2 = (
      await call("GET", "/api/clients/clientX/messages", "dietitianA", undefined, {
        limit: "2",
        cursor: page1.nextCursor!,
      })
    ).body as { items: MessageBody[]; nextCursor: string | null };
    expect(page2.items.map((m) => m.text)).toEqual(["1"]);
    expect(page2.nextCursor).toBeNull();

    const read = await call("PATCH", "/api/clients/clientX/messages/read", "dietitianA");
    expect(read.status).toBe(200);
    const readAt = (read.body as { readAt: string }).readAt;

    // Okunduktan sonra gelen yeni mesaj okunmamış kalır.
    await call("POST", "/api/clients/clientX/messages", "clientX", { text: "4" });
    const after = (await call("GET", "/api/clients/clientX/messages", "dietitianA")).body as {
      items: MessageBody[];
      unread: number;
    };
    expect(after.unread).toBe(1);
    expect(after.items.map((m) => [m.text, m.readAt])).toEqual([
      ["4", undefined],
      ["3", readAt],
      ["2", readAt],
      ["1", readAt],
    ]);
    // Danışanın kendi görünümünde de mesajlarının okunduğu görünür.
    const clientView = (await call("GET", "/api/clients/clientX/messages", "clientX")).body as {
      items: MessageBody[];
      unread: number;
    };
    expect(clientView.unread).toBe(0);
    expect(clientView.items[1]?.readAt).toBe(readAt);
  });

  it("diyetisyen yazınca danışana bildirim + push düşer, danışanın sayacı artar; danışan okuyunca sıfırlanır", async () => {
    const { call, mem, pushed } = setup();
    mem.seed({ PK: "CLIENT#clientX", SK: "PUSH#dev1", expoPushToken: "ExponentPushToken[abc]" });
    const res = await call("POST", "/api/clients/clientX/messages", "dietitianA", {
      text: "Yumurta yerine 60 g lor peyniri olabilir.",
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ senderRole: "DIETITIAN", dietitianId: "sub-dA" });

    const notes = (await call("GET", "/api/me/notifications", "clientX")).body as {
      items: { type: string; title: string; link?: string }[];
    };
    expect(notes.items[0]).toMatchObject({
      type: "MESSAGE",
      title: "Diyetisyeninizden yeni mesaj",
      link: "/messages",
    });
    expect(pushed).toHaveLength(1);
    expect(pushed[0]).toMatchObject({ to: "ExponentPushToken[abc]", data: { type: "MESSAGE" } });

    const mine = (await call("GET", "/api/clients/clientX/messages", "clientX")).body as { unread: number };
    expect(mine.unread).toBe(1);
    await call("PATCH", "/api/clients/clientX/messages/read", "clientX");
    expect(mem.getItem("CLIENT#clientX", "MSG_THREAD")).toMatchObject({ unreadByClient: 0 });
  });

  it("danışan yazdığında kendi tarafına bildirim düşmez", async () => {
    const { call, pushed, mem } = setup();
    await call("POST", "/api/clients/clientX/messages", "clientX", { text: "Selam" });
    expect(pushed).toHaveLength(0);
    expect(mem.all().some((i) => String(i.SK).startsWith("NOTIF#"))).toBe(false);
  });

  it("izolasyon: başka danışan, başka kiracı ve platform yöneticisi konuşmaya erişemez", async () => {
    const { call } = setup();
    await call("POST", "/api/clients/clientX/messages", "clientX", { text: "Gizli" });
    for (const who of ["clientY", "dietitianB", "admin"] as const) {
      expect((await call("GET", "/api/clients/clientX/messages", who)).status).toBe(403);
      expect((await call("POST", "/api/clients/clientX/messages", who, { text: "x" })).status).toBe(403);
      expect((await call("PATCH", "/api/clients/clientX/messages/read", who)).status).toBe(403);
    }
    expect((await call("GET", "/api/messages/threads", "clientX")).status).toBe(403);
    const other = await call("GET", "/api/messages/threads", "dietitianB");
    expect(other.body).toEqual({ items: [], totalUnread: 0 });
  });

  it("boş, çok uzun veya bozuk mesaj reddedilir; konuşma yokken okundu işaretleme no-op", async () => {
    const { call } = setup();
    expect((await call("POST", "/api/clients/clientX/messages", "clientX", { text: "   " })).status).toBe(
      400,
    );
    expect(
      (await call("POST", "/api/clients/clientX/messages", "clientX", { text: "a".repeat(2001) })).status,
    ).toBe(400);
    expect((await call("POST", "/api/clients/clientX/messages", "clientX", {})).status).toBe(400);
    const read = await call("PATCH", "/api/clients/clientX/messages/read", "clientX");
    expect(read).toMatchObject({ status: 200, body: { readAt: null } });
    const list = await call("GET", "/api/clients/clientX/messages", "clientX");
    expect(list.body).toEqual({ items: [], nextCursor: null, unread: 0 });
  });
});
