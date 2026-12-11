import { describe, expect, it, vi } from "vitest";
import { buildSeedItems } from "../src/scripts/seed-foods.js";
import { claimsToAuthContext } from "../src/shared/auth/authenticate.js";
import { Db } from "../src/shared/db/dynamo.js";
import { MediaStorage } from "../src/shared/s3/media.js";
import type { PushMessage } from "../src/shared/push/expo.js";
import { MemoryDynamo } from "./fakes/memory-dynamo.js";
import { bearer, createTestApp, fakeIdentity, request, sequentialIds } from "./helpers.js";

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
const tenant = (tenantId: string, extra: Record<string, unknown> = {}) => ({
  PK: `TENANT#${tenantId}`,
  SK: "PROFILE",
  GSI1PK: "ALL_TENANTS",
  GSI1SK: `TENANT#${tenantId}`,
  entity: "TENANT",
  tenantId,
  name: `Dyt. ${tenantId}`,
  email: `${tenantId}@clinic.com`,
  clinicName: `${tenantId} Klinik`,
  status: "ACTIVE",
  createdAt: "2026-11-01T08:00:00.000Z",
  ...extra,
});

type Who = Parameters<typeof bearer>[0];

function setup(tenantExtra: Record<string, unknown> = {}) {
  const mem = new MemoryDynamo().seed(
    ...buildSeedItems("2026-12-01T00:00:00.000Z"),
    tenant("tenantA", tenantExtra),
    tenant("tenantB"),
    profile("tenantA", "clientX", "Ali Demir"),
    profile("tenantA", "clientY", "Zeynep Kaya"),
    profile("tenantB", "clientZ", "Mert Can"),
  );
  const pushed: PushMessage[] = [];
  const identity = fakeIdentity();
  const { app } = createTestApp(undefined, {
    db: new Db(mem.client, "nutfeat-test"),
    newId: sequentialIds("id"),
    identity: identity.provider,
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
  return { mem, call, pushed, identity };
}

const tanita = {
  measuredAt: "2026-11-01",
  weightKg: 82.4,
  bodyFatPct: 27.1,
  muscleMassKg: 31.2,
  bodyWaterPct: 52,
  waistCm: 94,
};

describe("Ölçümler & Tanita", () => {
  it("diyetisyen Tanita girer, danışan ev ölçümü ekler; farklar alan bazında hesaplanır", async () => {
    const { call, pushed } = setup();
    expect((await call("POST", "/api/clients/clientX/tanita", "dietitianA", tanita)).status).toBe(201);
    const self = await call("POST", "/api/clients/clientX/measurements", "clientX", {
      measuredAt: "2026-11-15",
      weightKg: 81.1,
      waistCm: 92.5,
      hipCm: 104,
    });
    expect(self.status).toBe(201);
    expect(self.body).toMatchObject({ source: "SELF", tenantId: "tenantA" });

    const res = await call("GET", "/api/clients/clientX/measurements", "dietitianA");
    const body = res.body as { items: { source: string; delta: object }[]; totalChange: object };
    expect(body.items.map((i) => i.source)).toEqual(["TANITA", "SELF"]);
    expect(body.items[1]?.delta).toEqual({ weightKg: -1.3, waistCm: -1.5 });
    expect(body.totalChange).toEqual({ weightKg: -1.3, waistCm: -1.5 });
    expect(pushed).toHaveLength(0); // push token yok → push yok, bildirim yine yazılır
    const notes = await call("GET", "/api/me/notifications", "clientX");
    expect((notes.body as { unreadCount: number }).unreadCount).toBe(1);
  });

  it("danışan Tanita giremez ve Tanita kaydını silemez; kendi ölçümünü silebilir", async () => {
    const { call } = setup();
    expect((await call("POST", "/api/clients/clientX/tanita", "clientX", tanita)).status).toBe(403);
    const t = await call("POST", "/api/clients/clientX/tanita", "dietitianA", tanita);
    const tid = (t.body as { measurementId: string }).measurementId;
    const del = (id: string, who: Who, measuredAt: string) =>
      call("DELETE", `/api/clients/clientX/measurements/${id}`, who, undefined, { measuredAt });
    expect((await del(tid, "clientX", "2026-11-01")).status).toBe(403);

    const s = await call("POST", "/api/clients/clientX/measurements", "clientX", {
      measuredAt: "2026-11-20",
      weightKg: 80,
    });
    expect(
      (await del((s.body as { measurementId: string }).measurementId, "clientX", "2026-11-20")).status,
    ).toBe(204);
    expect((await del(tid, "dietitianA", "2026-11-01")).status).toBe(204);
  });

  it("izolasyon: başka kiracının diyetisyeni ve başka danışan ölçümleri göremez", async () => {
    const { call } = setup();
    await call("POST", "/api/clients/clientX/tanita", "dietitianA", tanita);
    expect((await call("GET", "/api/clients/clientX/measurements", "dietitianB")).status).toBe(403);
    expect((await call("GET", "/api/clients/clientX/measurements", "clientY")).status).toBe(403);
    expect((await call("GET", "/api/clients/clientX/measurements", "admin")).status).toBe(403);
  });
});

describe("Ölçüm düzenleme & klinik ölçüm", () => {
  it("diyetisyen danışan adına kilo/çevre ölçümü (CLINIC) ekler; danışan silemez ve düzenleyemez", async () => {
    const { call } = setup();
    const res = await call("POST", "/api/clients/clientX/measurements", "dietitianA", {
      measuredAt: "2026-11-10",
      weightKg: 80.2,
      chestCm: 101,
      armCm: 31,
      thighCm: 58,
      dietitianNote: "Kontrol",
      clientNote: "yok sayılır",
    });
    expect(res.status).toBe(201);
    const m = res.body as {
      measurementId: string;
      source: string;
      dietitianNote?: string;
      clientNote?: string;
    };
    expect(m).toMatchObject({ source: "CLINIC", dietitianNote: "Kontrol", chestCm: 101 });
    expect(m.clientNote).toBeUndefined();
    const notes = await call("GET", "/api/me/notifications", "clientX");
    expect((notes.body as { unreadCount: number }).unreadCount).toBe(1);

    const patch = (who: Who, body: unknown, measuredAt = "2026-11-10") =>
      call("PATCH", `/api/clients/clientX/measurements/${m.measurementId}`, who, body, { measuredAt });
    expect((await patch("clientX", { weightKg: 70 })).status).toBe(403);
    expect(
      (
        await call("DELETE", `/api/clients/clientX/measurements/${m.measurementId}`, "clientX", undefined, {
          measuredAt: "2026-11-10",
        })
      ).status,
    ).toBe(403);
    expect((await patch("dietitianB", { weightKg: 70 })).status).toBe(403);
  });

  it("diyetisyen Tanita kaydını düzenler: alan kaldırma, tarih taşıma ve zorunlu alan koruması", async () => {
    const { call, mem } = setup();
    const t = await call("POST", "/api/clients/clientX/tanita", "dietitianA", {
      ...tanita,
      boneMassKg: 3.1,
      segmental: { trunk: { fatPct: 28, muscleKg: 25.1 } },
    });
    const id = (t.body as { measurementId: string }).measurementId;
    const patch = (body: unknown, measuredAt: string) =>
      call("PATCH", `/api/clients/clientX/measurements/${id}`, "dietitianA", body, { measuredAt });

    expect((await patch({ bodyFatPct: null }, "2026-11-01")).status).toBe(400);
    const r = await patch({ weightKg: 81.9, waistCm: null, measuredAt: "2026-11-03" }, "2026-11-01");
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({
      weightKg: 81.9,
      measuredAt: "2026-11-03",
      source: "TANITA",
      boneMassKg: 3.1,
    });
    expect(r.body).not.toHaveProperty("waistCm");
    expect(mem.getItem("CLIENT#clientX", `TANITA#2026-11-01#${id}`)).toBeUndefined();
    expect(mem.getItem("CLIENT#clientX", `TANITA#2026-11-03#${id}`)).toMatchObject({ weightKg: 81.9 });
    // Eski tarihle ikinci düzenleme artık 404.
    expect((await patch({ weightKg: 80 }, "2026-11-01")).status).toBe(404);

    const list = await call("GET", "/api/clients/clientX/measurements", "dietitianA");
    expect((list.body as { items: { segmental?: object }[] }).items[0]?.segmental).toEqual({
      trunk: { fatPct: 28, muscleKg: 25.1 },
    });
  });

  it("danışan kendi ev ölçümünü düzenler; diyetisyen notunu değiştiremez", async () => {
    const { call } = setup();
    const s = await call("POST", "/api/clients/clientX/measurements", "clientX", {
      measuredAt: "2026-11-20",
      weightKg: 80,
      dietitianNote: "danışan yazamaz",
    });
    const body = s.body as { measurementId: string; dietitianNote?: string };
    expect(body.dietitianNote).toBeUndefined();
    const patch = (b: unknown) =>
      call("PATCH", `/api/clients/clientX/measurements/${body.measurementId}`, "clientX", b, {
        measuredAt: "2026-11-20",
      });
    expect((await patch({ weightKg: 79.5, hipCm: 101 })).body).toMatchObject({ weightKg: 79.5, hipCm: 101 });
    expect((await patch({ dietitianNote: "x" })).status).toBe(403);
    expect((await patch({})).status).toBe(400);
  });
});

describe("Tahliller", () => {
  async function uploadLab(call: ReturnType<typeof setup>["call"]) {
    const ticket = await call("POST", "/api/clients/clientX/lab-results/upload-url", "clientX", {
      mimeType: "application/pdf",
      sizeBytes: 200_000,
      testDate: "2026-12-02",
    });
    expect(ticket.status).toBe(200);
    const t = ticket.body as { labId: string; key: string; uploadUrl: string };
    expect(t.key).toBe(`tenants/tenantA/clients/clientX/lab-results/2026-12/${t.labId}/document.pdf`);
    return call("POST", "/api/clients/clientX/lab-results", "clientX", {
      labId: t.labId,
      title: "Hemogram",
      testDate: "2026-12-02",
      fileKey: t.key,
      mimeType: "application/pdf",
      clientNote: "Açlık kan şekeri dahil",
    });
  }

  it("danışan yükler, diyetisyen kuyruktan görür, değerlendirir; not danışana döner", async () => {
    const { call } = setup();
    const created = await uploadLab(call);
    expect(created.status).toBe(201);
    const lab = created.body as { labId: string; fileUrl: string; status: string };
    expect(lab.status).toBe("PENDING_REVIEW");
    expect(lab.fileUrl).toContain("X-Amz-Expires=300");

    const queue = await call("GET", "/api/lab-results", "dietitianA");
    expect((queue.body as { items: { clientName: string }[] }).items[0]?.clientName).toBe("Ali Demir");
    expect(((await call("GET", "/api/lab-results", "dietitianB")).body as { items: [] }).items).toHaveLength(
      0,
    );

    const reviewed = await call(
      "POST",
      `/api/clients/clientX/lab-results/${lab.labId}/review`,
      "dietitianA",
      {
        testDate: "2026-12-02",
        status: "REVIEWED",
        comment: "B12 düşük, takviye başlayalım.",
      },
    );
    expect(reviewed.status).toBe(200);
    const mine = await call("GET", "/api/clients/clientX/lab-results", "clientX");
    expect((mine.body as { items: { dietitianComment: string; status: string }[] }).items[0]).toMatchObject({
      status: "REVIEWED",
      dietitianComment: "B12 düşük, takviye başlayalım.",
    });
    const pending = await call("GET", "/api/lab-results", "dietitianA");
    expect((pending.body as { items: [] }).items).toHaveLength(0);
    const notes = await call("GET", "/api/me/notifications", "clientX");
    expect((notes.body as { items: { type: string }[] }).items[0]?.type).toBe("LAB_REVIEWED");
  });

  it("başka danışanın dosya anahtarıyla tahlil kaydı oluşturulamaz", async () => {
    const { call } = setup();
    const res = await call("POST", "/api/clients/clientX/lab-results", "clientX", {
      labId: "lab1",
      title: "Hemogram",
      testDate: "2026-12-02",
      fileKey: "tenants/tenantA/clients/clientY/lab-results/2026-12/lab1/document.pdf",
      mimeType: "application/pdf",
    });
    expect(res.status).toBe(403);
    expect((await call("POST", "/api/clients/clientX/lab-results", "clientY", {})).status).toBe(403);
  });
});

describe("Profil fotoğrafı & bildirimler", () => {
  it("danışan kendi klasörüne avatar yükler; başka anahtar bağlanamaz; diyetisyen kartı görünür", async () => {
    const { call } = setup({ title: "Uzm. Dyt." });
    const t = await call("POST", "/api/me/avatar/upload-url", "clientX", {
      mimeType: "image/jpeg",
      sizeBytes: 90_000,
    });
    const key = (t.body as { key: string }).key;
    expect(key.startsWith("tenants/tenantA/clients/clientX/avatar/")).toBe(true);
    expect(
      (
        await call("PUT", "/api/me/avatar", "clientX", {
          key: "tenants/tenantA/clients/clientY/avatar/a.jpg",
        })
      ).status,
    ).toBe(403);
    const set = await call("PUT", "/api/me/avatar", "clientX", { key });
    expect((set.body as { avatarUrl: string }).avatarUrl).toContain(
      encodeURIComponent("avatar/").slice(0, 6),
    );

    const list = await call("GET", "/api/clients", "dietitianA");
    const x = (list.body as { items: { clientId: string; avatarUrl: string | null }[] }).items.find(
      (c) => c.clientId === "clientX",
    );
    expect(x?.avatarUrl).toBeTruthy();

    const me = await call("GET", "/api/me", "clientX");
    expect((me.body as { dietitian: object }).dietitian).toMatchObject({
      name: "Dyt. tenantA",
      title: "Uzm. Dyt.",
    });
    expect(
      (await call("POST", "/api/me/avatar/upload-url", "admin", { mimeType: "image/jpeg", sizeBytes: 1 }))
        .status,
    ).toBe(403);
  });

  it("diyetisyen klinik logosu yükler, değiştirir, kaldırır; danışan kartında ve /me'de döner", async () => {
    const deleted: string[] = [];
    const spy = vi
      .spyOn(MediaStorage.prototype, "deleteObject")
      .mockImplementation(async (key: string) => void deleted.push(key));
    try {
      const { call, mem } = setup();
      // Logo yokken: /me ve danışan kartında null (PDF'te kırık görsel yerine ad/unvan).
      expect((await call("GET", "/api/me", "dietitianA")).body).toMatchObject({ clinicLogoUrl: null });
      expect(
        ((await call("GET", "/api/me", "clientX")).body as { dietitian: object }).dietitian,
      ).toMatchObject({
        clinicLogoUrl: null,
      });

      const svg = await call("POST", "/api/me/clinic-logo/upload-url", "dietitianA", {
        mimeType: "image/svg+xml",
        sizeBytes: 4_000,
      });
      expect(svg.status).toBe(200);
      const svgTicket = svg.body as { key: string; headers: Record<string, string>; expiresIn: number };
      expect(svgTicket.key).toMatch(/^tenants\/tenantA\/profile\/logo\/.+\.svg$/);
      expect(svgTicket.headers["Content-Type"]).toBe("image/svg+xml");
      expect(svgTicket.expiresIn).toBe(60);

      const set1 = await call("PUT", "/api/me/clinic-logo", "dietitianA", { key: svgTicket.key });
      expect(set1.status).toBe(200);
      const url1 = (set1.body as { clinicLogoUrl: string }).clinicLogoUrl;
      expect(url1).toContain("profile/logo/");
      // SVG indirme olarak sunulur (doğrudan açılırsa betik çalışmasın).
      expect(decodeURIComponent(url1)).toContain("response-content-disposition=attachment");
      expect(mem.getItem("TENANT#tenantA", "PROFILE")?.clinicLogoKey).toBe(svgTicket.key);

      const png = await call("POST", "/api/me/clinic-logo/upload-url", "dietitianA", {
        mimeType: "image/png",
        sizeBytes: 300_000,
      });
      const pngKey = (png.body as { key: string }).key;
      expect(pngKey.endsWith(".png")).toBe(true);
      await call("PUT", "/api/me/clinic-logo", "dietitianA", { key: pngKey });
      expect(deleted).toEqual([svgTicket.key]);

      const me = (await call("GET", "/api/me", "dietitianA")).body as { clinicLogoUrl: string };
      expect(me.clinicLogoUrl).toContain("profile/logo/");
      const card = (
        (await call("GET", "/api/me", "clientX")).body as { dietitian: { clinicLogoUrl: string } }
      ).dietitian;
      expect(card.clinicLogoUrl).toContain("profile/logo/");
      const patched = await call("PATCH", "/api/me/profile", "dietitianA", { title: "Uzm. Dyt." });
      expect((patched.body as { clinicLogoUrl: string }).clinicLogoUrl).toContain("profile/logo/");

      const removed = await call("DELETE", "/api/me/clinic-logo", "dietitianA");
      expect(removed.body).toEqual({ clinicLogoUrl: null });
      expect(deleted).toEqual([svgTicket.key, pngKey]);
      expect((await call("GET", "/api/me", "dietitianA")).body).toMatchObject({ clinicLogoUrl: null });
    } finally {
      spy.mockRestore();
    }
  });

  it("logo yüklemesi tip/boyut doğrular; başka kiracının dosyası bağlanamaz; yalnızca diyetisyen", async () => {
    const { call } = setup();
    const up = (who: Who, mimeType: string, sizeBytes: number) =>
      call("POST", "/api/me/clinic-logo/upload-url", who, { mimeType, sizeBytes });
    expect((await up("dietitianA", "image/gif", 1_000)).status).toBe(400);
    expect((await up("dietitianA", "application/pdf", 1_000)).status).toBe(400);
    expect((await up("dietitianA", "image/png", 2 * 1024 * 1024 + 1)).status).toBe(400);
    expect((await up("clientX", "image/png", 1_000)).status).toBe(403);
    expect((await up("admin", "image/png", 1_000)).status).toBe(403);
    const foreign = [
      "tenants/tenantB/profile/logo/x.png",
      "tenants/tenantA/profile/avatar/x.jpg",
      "tenants/tenantA/profile/logo/../../x.png",
    ];
    for (const key of foreign) {
      expect((await call("PUT", "/api/me/clinic-logo", "dietitianA", { key })).status).toBe(403);
    }
    expect((await call("DELETE", "/api/me/clinic-logo", "clientX")).status).toBe(403);
  });

  it("push token kaydı + tercih kapalıysa push gönderilmez; okundu işaretleme", async () => {
    const { call, pushed } = setup();
    await call("POST", "/api/me/push-token", "clientX", {
      deviceId: "dev1",
      expoPushToken: "ExponentPushToken[abc]",
      platform: "android",
    });
    await call("POST", "/api/clients/clientX/tanita", "dietitianA", tanita);
    expect(pushed).toHaveLength(1);
    expect(pushed[0]?.to).toBe("ExponentPushToken[abc]");

    const prefsRes = await call("PATCH", "/api/me/notification-prefs", "clientX", {
      dietitianComments: false,
    });
    expect((prefsRes.body as { dietitianComments: boolean }).dietitianComments).toBe(false);
    await call("POST", "/api/clients/clientX/tanita", "dietitianA", { ...tanita, measuredAt: "2026-11-20" });
    expect(pushed).toHaveLength(1);

    expect(
      ((await call("POST", "/api/me/notifications/read", "clientX", {})).body as { updated: number }).updated,
    ).toBe(2);
    expect(
      ((await call("GET", "/api/me/notifications", "clientX")).body as { unreadCount: number }).unreadCount,
    ).toBe(0);
  });
});

describe("7 günlük özet", () => {
  it("SUMMARY kaydı olmayan günler boş döner; su ve uyku senkronu yansır", async () => {
    const { call } = setup();
    await call("POST", "/api/clients/clientX/days/2026-12-05/water", "clientX", { amountMl: 250 });
    await call("PUT", "/api/clients/clientX/days/2026-12-05/sleep", "clientX", {
      durationHours: 7.5,
      quality: 4,
    });
    const res = await call("GET", "/api/clients/clientX/summaries", "dietitianA", undefined, { days: "7" });
    const items = (
      res.body as { items: { date: string; waterConsumedMl: number; sleepDurationHours: number | null }[] }
    ).items;
    expect(items).toHaveLength(7);
    expect(items[6]).toMatchObject({ date: "2026-12-05", waterConsumedMl: 250, sleepDurationHours: 7.5 });
    expect(items[0]).toMatchObject({ date: "2026-11-29", waterConsumedMl: 0, sleepDurationHours: null });
    expect((await call("GET", "/api/clients/clientX/summaries", "dietitianB")).status).toBe(403);
  });
});

describe("Günlük adım takibi", () => {
  it("adım girişi özete işlenir; varsayılan hedef 8.000, diyetisyen hedefi değiştirebilir", async () => {
    const { call } = setup();
    let res = await call("PUT", "/api/clients/clientX/days/2026-12-05/steps", "clientX", { steps: 7450 });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ summary: { steps: 7450, targetSteps: 8000, stepsCompletionPct: 93 } });

    expect((await call("PATCH", "/api/clients/clientX/targets", "dietitianA", { steps: 10000 })).status).toBe(
      200,
    );
    res = await call("PUT", "/api/clients/clientX/days/2026-12-05/steps", "clientX", { steps: 9000 });
    expect(res.body).toMatchObject({ summary: { steps: 9000, targetSteps: 10000, stepsCompletionPct: 90 } });

    const day = await call("GET", "/api/clients/clientX/days/2026-12-05", "dietitianA");
    expect(day.body).toMatchObject({ steps: 9000, summary: { steps: 9000, targetSteps: 10000 } });

    await call("PUT", "/api/clients/clientX/days/2026-12-04/steps", "clientX", { steps: 6000 });
    const week = await call("GET", "/api/clients/clientX/summaries", "dietitianA", undefined, { days: "7" });
    expect(week.body).toMatchObject({ avgSteps: 7500 });
    expect((week.body as { items: { steps: number }[] }).items[6]).toMatchObject({ steps: 9000 });
  });

  it("izolasyon ve doğrulama: başka danışan/diyetisyen adım yazamaz, geçersiz değer 400", async () => {
    const { call } = setup();
    const path = "/api/clients/clientX/days/2026-12-05/steps";
    expect((await call("PUT", path, "clientY", { steps: 100 })).status).toBe(403);
    expect((await call("PUT", path, "dietitianA", { steps: 100 })).status).toBe(403);
    expect((await call("PUT", path, "clientX", { steps: -5 })).status).toBe(400);
    expect((await call("PUT", path, "clientX", { steps: 1.5 })).status).toBe(400);
  });
});

describe("Super Admin", () => {
  it("SUPER_ADMIN grubu PLATFORM_ADMIN yetkisi verir", () => {
    expect(claimsToAuthContext({ sub: "s1", "cognito:groups": ["SUPER_ADMIN"] }).role).toBe("PLATFORM_ADMIN");
  });

  it("diyetisyen ve danışan admin uçlarına erişemez", async () => {
    const { call } = setup();
    for (const who of ["dietitianA", "clientX"] as const) {
      expect((await call("GET", "/api/admin/overview", who)).status).toBe(403);
      expect((await call("POST", "/api/admin/dietitians", who, {})).status).toBe(403);
      expect((await call("PATCH", "/api/admin/foods/yulaf-ezmesi-cig", who, { active: false })).status).toBe(
        403,
      );
    }
  });

  it("diyetisyen oluşturur, pasife alır ve kota uygular", async () => {
    const { call, identity } = setup();
    const created = await call("POST", "/api/admin/dietitians", "admin", {
      name: "Dyt. Ece Yıldız",
      email: "Ece@Klinik.com",
      clinicName: "Ece Beslenme",
      clientQuota: 5,
    });
    expect(created.status).toBe(201);
    expect(identity.users.get("ece@klinik.com")).toBeTruthy();

    const list = await call("GET", "/api/admin/dietitians", "admin");
    const rows = (list.body as { items: { tenantId: string; clientsCount: number }[] }).items;
    expect(rows).toHaveLength(3);
    expect(rows.find((r) => r.tenantId === "tenantA")?.clientsCount).toBe(2);

    const quota = await call("PATCH", "/api/admin/dietitians/tenantA", "admin", { clientQuota: 2 });
    expect(quota.body).toMatchObject({ clientQuota: 2, clientsCount: 2 });
    const blocked = await call("POST", "/api/clients", "dietitianA", {
      fullName: "Yeni Danışan",
      email: "yeni@example.com",
      targets,
    });
    expect(blocked.status).toBe(409);
    expect((blocked.body as { error: { code: string } }).error.code).toBe("CLIENT_QUOTA_EXCEEDED");

    const off = await call("PATCH", "/api/admin/dietitians/tenantA", "admin", { status: "DISABLED" });
    expect(off.body).toMatchObject({ status: "DISABLED" });
    expect(identity.enabledChanges).toEqual([{ username: "tenantA@clinic.com", enabled: false }]);

    const overview = await call("GET", "/api/admin/overview", "admin");
    expect(overview.body).toMatchObject({
      dietitiansCount: 3,
      activeDietitiansCount: 2,
      activeClientsCount: 3,
    });
  });

  it("katalog: besin ekler, düzenler ve pasife alınan besin aramada çıkmaz", async () => {
    const { call } = setup();
    const created = await call("POST", "/api/admin/foods", "admin", {
      name: "Keçiboynuzu Pekmezi",
      category: "SWEETENER_SPREAD",
      per100g: { kcal: 293, protein: 2, carbs: 72, fat: 0.3 },
    });
    expect(created.status).toBe(201);
    const id = (created.body as { foodId: string }).foodId;
    const found = await call("GET", "/api/foods", "dietitianA", undefined, { q: "keciboynuzu" });
    expect((found.body as { items: { foodId: string }[] }).items.map((f) => f.foodId)).toContain(id);

    const edited = await call("PATCH", `/api/admin/foods/${id}`, "admin", {
      per100g: { kcal: 290, protein: 2.1, carbs: 71, fat: 0.3 },
      active: false,
    });
    expect(edited.body).toMatchObject({ active: false, per100g: { kcal: 290 } });
    const gone = await call("GET", "/api/foods", "dietitianA", undefined, { q: "keciboynuzu" });
    expect((gone.body as { items: { foodId: string }[] }).items.map((f) => f.foodId)).not.toContain(id);
    const adminSees = await call("GET", "/api/admin/foods", "admin", undefined, { q: "keciboynuzu" });
    expect((adminSees.body as { items: { foodId: string }[] }).items.map((f) => f.foodId)).toContain(id);
  });
});
