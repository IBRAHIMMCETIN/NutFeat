import { describe, expect, it } from "vitest";
import { Db } from "../src/shared/db/dynamo.js";
import { MediaStorage, mediaKeys } from "../src/shared/s3/media.js";
import { MemoryDynamo } from "./fakes/memory-dynamo.js";
import { bearer, createTestApp, fakeS3, request, sequentialIds } from "./helpers.js";

/** S3 silme çağrılarını kaydeden medya sahtesi (presign imzalama gerçek, ağ çağrısı yok). */
class RecordingMedia extends MediaStorage {
  readonly deleted: string[] = [];
  readonly purgedPrefixes: string[] = [];
  objects = new Set<string>();
  constructor() {
    super(fakeS3(), "nutfeat-media-test");
  }
  override async deleteObject(key: string) {
    this.deleted.push(key);
    this.objects.delete(key);
  }
  override async deletePrefix(prefix: string) {
    this.purgedPrefixes.push(prefix);
    const hit = [...this.objects].filter((k) => k.startsWith(prefix));
    hit.forEach((k) => this.objects.delete(k));
    return hit.length;
  }
}

const granted = { status: "GRANTED", policyVersion: "v1.0", at: "2026-12-01T08:00:00.000Z" };
const profile = (tenantId: string, clientId: string, extra: Record<string, unknown> = {}) => ({
  PK: `TENANT#${tenantId}`,
  SK: `CLIENT#${clientId}`,
  clientId,
  tenantId,
  fullName: `Danışan ${clientId}`,
  email: `${clientId}@example.com`,
  birthDate: "1990-04-12",
  targets: { kcal: 1800, protein: 110, carbs: 180, fat: 60, waterMl: 2500 },
  notificationPrefs: {
    mealReminders: true,
    waterReminders: true,
    supplementReminders: true,
    progressPhotoReminders: true,
    dietitianComments: true,
  },
  status: "ACTIVE",
  consents: { KVKK_GENERAL: granted, HEALTH_DATA_EXPLICIT: granted, PROGRESS_PHOTOS_EXPLICIT: granted },
  createdAt: "2026-12-01T08:00:00.000Z",
  updatedAt: "2026-12-01T08:00:00.000Z",
  ...extra,
});
const tenant = (tenantId: string, extra: Record<string, unknown> = {}) => ({
  PK: `TENANT#${tenantId}`,
  SK: "PROFILE",
  tenantId,
  name: `Dyt. ${tenantId}`,
  status: "ACTIVE",
  ...extra,
});

type Who = Parameters<typeof bearer>[0];

function setup(clientXExtra: Record<string, unknown> = {}, tenantAExtra: Record<string, unknown> = {}) {
  const mem = new MemoryDynamo().seed(
    tenant("tenantA", tenantAExtra),
    tenant("tenantB", { consents: { DIETITIAN_PHOTO_CONFIDENTIALITY: granted } }),
    profile("tenantA", "clientX", clientXExtra),
    profile("tenantA", "clientY"),
  );
  const media = new RecordingMedia();
  const { app } = createTestApp(undefined, {
    db: new Db(mem.client, "nutfeat-test"),
    media,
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
  return { mem, media, call };
}

const ticketBody = { date: "2026-12-05", angle: "FRONT", mimeType: "image/jpeg", sizeBytes: 350_000 };

async function upload(call: ReturnType<typeof setup>["call"], angle = "FRONT", date = "2026-12-05") {
  const t = await call("POST", "/api/clients/clientX/progress-photos/upload-url", "clientX", {
    ...ticketBody,
    angle,
    date,
  });
  expect(t.status).toBe(200);
  const ticket = t.body as { photoId: string; key: string };
  const res = await call("POST", "/api/clients/clientX/progress-photos", "clientX", {
    photoId: ticket.photoId,
    date,
    angle,
    imageKey: ticket.key,
    mimeType: "image/jpeg",
    label: "Başlangıç",
  });
  expect(res.status).toBe(201);
  return ticket;
}

describe("Gelişim fotoğrafı yükleme", () => {
  it("5 dk PUT + SSE başlığı; anahtar progress-photos/{diyetisyen}/{danışan}/{tarih}_{açı}_{uuid}.jpg", async () => {
    const { call } = setup();
    const res = await call("POST", "/api/clients/clientX/progress-photos/upload-url", "clientX", ticketBody);
    expect(res.status).toBe(200);
    const body = res.body as { key: string; expiresIn: number; headers: Record<string, string> };
    expect(body.key).toBe("progress-photos/tenantA/clientX/2026-12-05_FRONT_id-1.jpg");
    expect(body.expiresIn).toBe(300);
    expect(body.headers["x-amz-server-side-encryption"]).toBe("AES256");
  });

  it("fotoğraf rızası, sağlık verisi rızası, doğum tarihi ve 18 yaş kontrolleri", async () => {
    const path = "/api/clients/clientX/progress-photos/upload-url";
    const cases: [Record<string, unknown>, string][] = [
      [{ consents: { KVKK_GENERAL: granted, HEALTH_DATA_EXPLICIT: granted } }, "PHOTO_CONSENT_REQUIRED"],
      [
        {
          consents: {
            KVKK_GENERAL: granted,
            PROGRESS_PHOTOS_EXPLICIT: granted,
            HEALTH_DATA_EXPLICIT: { ...granted, status: "WITHDRAWN" },
          },
        },
        "HEALTH_CONSENT_REQUIRED",
      ],
      [{ birthDate: undefined }, "BIRTH_DATE_REQUIRED"],
      [{ birthDate: "2009-01-01" }, "UNDER_AGE"],
    ];
    for (const [extra, code] of cases) {
      const { call } = setup(extra);
      const res = await call("POST", path, "clientX", ticketBody);
      expect(res.status, code).toBe(403);
      expect((res.body as { error: { code: string } }).error.code).toBe(code);
    }
  });

  it("başka danışan adına yükleme, diyetisyen yüklemesi ve gelecek tarih reddedilir", async () => {
    const { call } = setup();
    expect(
      (await call("POST", "/api/clients/clientY/progress-photos/upload-url", "clientX", ticketBody)).status,
    ).toBe(403);
    expect(
      (await call("POST", "/api/clients/clientX/progress-photos/upload-url", "dietitianA", ticketBody))
        .status,
    ).toBe(403);
    expect(
      (
        await call("POST", "/api/clients/clientX/progress-photos/upload-url", "clientX", {
          ...ticketBody,
          date: "2027-01-01",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call("POST", "/api/clients/clientX/progress-photos/upload-url", "clientX", {
          ...ticketBody,
          mimeType: "application/pdf",
        })
      ).status,
    ).toBe(400);
  });

  it("başka danışanın anahtarı kayda bağlanamaz (403)", async () => {
    const { call } = setup();
    const res = await call("POST", "/api/clients/clientX/progress-photos", "clientX", {
      photoId: "p9",
      date: "2026-12-05",
      angle: "FRONT",
      imageKey: mediaKeys.progressPhoto("tenantA", "clientY", "2026-12-05", "FRONT", "p9", "jpg"),
      mimeType: "image/jpeg",
    });
    expect(res.status).toBe(403);
  });

  it("aynı slota yeniden yükleme eski dosyayı S3'ten siler", async () => {
    const { call, media, mem } = setup();
    const first = await upload(call);
    await upload(call);
    expect(media.deleted).toEqual([first.key]);
    expect(mem.all().filter((i) => String(i.SK).startsWith("PHOTO#"))).toHaveLength(1);
  });
});

describe("Gelişim fotoğrafı görüntüleme (yetki + taahhüt)", () => {
  it("danışan kendi fotoğraflarını tarih gruplu ve 10 dk URL ile görür", async () => {
    const { call } = setup();
    await upload(call, "FRONT");
    await upload(call, "SIDE");
    await upload(call, "BACK", "2026-11-05");
    const res = await call("GET", "/api/clients/clientX/progress-photos", "clientX");
    expect(res.status).toBe(200);
    const body = res.body as {
      sessions: {
        date: string;
        label?: string;
        photos: Record<string, { url: string; urlExpiresIn: number }>;
      }[];
    };
    expect(body.sessions.map((s) => s.date)).toEqual(["2026-12-05", "2026-11-05"]);
    expect(Object.keys(body.sessions[0]!.photos).sort()).toEqual(["FRONT", "SIDE"]);
    expect(body.sessions[0]!.label).toBe("Başlangıç");
    const front = body.sessions[0]!.photos.FRONT!;
    expect(front.urlExpiresIn).toBe(600);
    expect(new URL(front.url).searchParams.get("X-Amz-Expires")).toBe("600");
  });

  it("diyetisyen taahhüt onaylamadan 403 PHOTO_PLEDGE_REQUIRED; onaydan sonra görür", async () => {
    const { call, mem } = setup();
    await upload(call);
    const before = await call("GET", "/api/clients/clientX/progress-photos", "dietitianA");
    expect(before.status).toBe(403);
    expect((before.body as { error: { code: string } }).error.code).toBe("PHOTO_PLEDGE_REQUIRED");

    expect(
      (
        await call("POST", "/api/me/photo-privacy-pledge", "dietitianA", {
          policyVersion: "v1.0",
          accepted: false,
        })
      ).status,
    ).toBe(400);
    const pledge = await call("POST", "/api/me/photo-privacy-pledge", "dietitianA", {
      policyVersion: "v1.0",
      accepted: true,
    });
    expect(pledge.status).toBe(200);
    expect(
      mem
        .all()
        .some(
          (i) =>
            String(i.PK) === "TENANT#tenantA" &&
            String(i.SK).startsWith("CONSENT#DIETITIAN_PHOTO_CONFIDENTIALITY#"),
        ),
    ).toBe(true);

    const after = await call("GET", "/api/clients/clientX/progress-photos", "dietitianA");
    expect(after.status).toBe(200);
    expect((after.body as { sessions: unknown[] }).sessions).toHaveLength(1);
    const me = await call("GET", "/api/me", "dietitianA");
    expect((me.body as { photoPledgeRequired: boolean }).photoPledgeRequired).toBe(false);
  });

  it("başka kiracının diyetisyeni, başka danışan ve platform yöneticisi 403 alır", async () => {
    const { call } = setup();
    await upload(call);
    expect((await call("GET", "/api/clients/clientX/progress-photos", "dietitianB")).status).toBe(403);
    expect((await call("GET", "/api/clients/clientX/progress-photos", "clientY")).status).toBe(403);
    expect((await call("GET", "/api/clients/clientX/progress-photos", "admin")).status).toBe(403);
  });
});

describe("Kalıcı silme ve rıza geri çekme (unutulma hakkı)", () => {
  it("tekli silme: DynamoDB kaydı ve S3 nesnesi silinir; diyetisyen silemez", async () => {
    const { call, media, mem } = setup();
    const t = await upload(call);
    expect(
      (await call("DELETE", "/api/clients/clientX/progress-photos/2026-12-05/FRONT", "dietitianA")).status,
    ).toBe(403);
    expect(
      (await call("DELETE", "/api/clients/clientX/progress-photos/2026-12-05/FRONT", "clientY")).status,
    ).toBe(403);
    const res = await call("DELETE", "/api/clients/clientX/progress-photos/2026-12-05/FRONT", "clientX");
    expect(res.status).toBe(200);
    expect(media.deleted).toContain(t.key);
    expect(mem.getItem("CLIENT#clientX", "PHOTO#2026-12-05#FRONT")).toBeUndefined();
    expect(
      (await call("DELETE", "/api/clients/clientX/progress-photos/2026-12-05/FRONT", "clientX")).status,
    ).toBe(404);
  });

  it("rızayı geri çekmek tüm fotoğrafları (yetim dosyalar dahil) siler ve yeni yüklemeyi kilitler", async () => {
    const { call, media, mem } = setup();
    const a = await upload(call, "FRONT");
    const b = await upload(call, "BACK", "2026-11-01");
    media.objects = new Set([
      a.key,
      b.key,
      "progress-photos/tenantA/clientX/orphan_FRONT_x.jpg",
      "progress-photos/tenantA/clientY/keep.jpg",
    ]);

    const res = await call("POST", "/api/me/consents/withdraw", "clientX", {
      type: "PROGRESS_PHOTOS_EXPLICIT",
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ deletedRecords: 2, deletedObjects: 3 });
    expect(media.purgedPrefixes).toEqual(["progress-photos/tenantA/clientX/"]);
    expect([...media.objects]).toEqual(["progress-photos/tenantA/clientY/keep.jpg"]);
    expect(
      mem.all().filter((i) => i.PK === "CLIENT#clientX" && String(i.SK).startsWith("PHOTO#")),
    ).toHaveLength(0);
    expect(mem.getItem("TENANT#tenantA", "CLIENT#clientX")?.consents).toMatchObject({
      PROGRESS_PHOTOS_EXPLICIT: { status: "WITHDRAWN" },
    });
    const ledger = mem
      .all()
      .filter(
        (i) => i.PK === "CLIENT#clientX" && String(i.SK).startsWith("CONSENT#PROGRESS_PHOTOS_EXPLICIT#"),
      );
    expect(ledger).toHaveLength(1);
    expect(ledger[0]).toMatchObject({ status: "WITHDRAWN", actorRole: "CLIENT", tenantId: "tenantA" });

    const again = await call(
      "POST",
      "/api/clients/clientX/progress-photos/upload-url",
      "clientX",
      ticketBody,
    );
    expect((again.body as { error: { code: string } }).error.code).toBe("PHOTO_CONSENT_REQUIRED");
  });

  it("toplu silme rıza korunarak yapılabilir; sağlık rızası bu uçtan geri çekilemez", async () => {
    const { call, mem } = setup();
    await upload(call);
    const res = await call("DELETE", "/api/clients/clientX/progress-photos", "clientX");
    expect(res.status).toBe(200);
    expect(mem.getItem("CLIENT#clientX", "PHOTO#2026-12-05#FRONT")).toBeUndefined();
    expect((await call("DELETE", "/api/clients/clientX/progress-photos", "dietitianA")).status).toBe(403);
    expect(
      (await call("POST", "/api/me/consents/withdraw", "clientX", { type: "HEALTH_DATA_EXPLICIT" })).status,
    ).toBe(400);
  });
});

describe("KVKK onay defteri", () => {
  it("rıza verme ayrı defter kaydı ve profil özeti yazar; eski sürüm 409", async () => {
    const { call, mem } = setup({ consents: { KVKK_GENERAL: granted, HEALTH_DATA_EXPLICIT: granted } });
    expect(
      (
        await call("POST", "/api/me/consents", "clientX", {
          type: "PROGRESS_PHOTOS_EXPLICIT",
          policyVersion: "v0.9",
          accepted: true,
        })
      ).status,
    ).toBe(409);
    const res = await call("POST", "/api/me/consents", "clientX", {
      type: "PROGRESS_PHOTOS_EXPLICIT",
      policyVersion: "v1.0",
      accepted: true,
    });
    expect(res.status).toBe(200);
    expect(mem.getItem("TENANT#tenantA", "CLIENT#clientX")?.consents).toMatchObject({
      PROGRESS_PHOTOS_EXPLICIT: { status: "GRANTED", policyVersion: "v1.0", at: "2026-12-05T10:00:00.000Z" },
    });
    const history = await call("GET", "/api/me/consents", "clientX");
    expect((history.body as { history: { type: string; acceptedAt: string }[] }).history[0]).toMatchObject({
      type: "PROGRESS_PHOTOS_EXPLICIT",
      acceptedAt: "2026-12-05T10:00:00.000Z",
    });
    // Diyetisyen danışan rızası veremez.
    expect(
      (
        await call("POST", "/api/me/consents", "dietitianA", {
          type: "PROGRESS_PHOTOS_EXPLICIT",
          policyVersion: "v1.0",
          accepted: true,
        })
      ).status,
    ).toBe(403);
  });

  it("ilk kurulum onayı genel + sağlık verisi rızasını ayrı defter kayıtları olarak yazar", async () => {
    const { call, mem } = setup({ consents: undefined, status: "INVITED" });
    const me1 = await call("GET", "/api/me", "clientX");
    expect(me1.body, JSON.stringify(me1.body)).toMatchObject({ kvkkConsentRequired: true });
    const res = await call("POST", "/api/me/kvkk-consent", "clientX", {
      disclosureVersion: "v1.0",
      explicitConsentVersion: "v1.0",
      accepted: true,
      termsAccepted: true,
      healthDataExplicit: true,
    });
    expect(res.status).toBe(200);
    const types = mem
      .all()
      .filter((i) => i.PK === "CLIENT#clientX" && String(i.SK).startsWith("CONSENT#"))
      .map((i) => i.type)
      .sort();
    expect(types).toEqual(["HEALTH_DATA_EXPLICIT", "KVKK_GENERAL"]);
    const me2 = await call("GET", "/api/me", "clientX");
    expect(me2.body).toMatchObject({
      kvkkConsentRequired: false,
      progressPhotos: { consentGranted: false, eligibility: { allowed: true, age: 36 } },
    });
  });

  it("sağlık verisi rızası yoksa öğün ve tahlil yüklemesi engellenir", async () => {
    const { call } = setup({ consents: undefined });
    const meal = await call("POST", "/api/meal-logs/upload-url", "clientX", {
      date: "2026-12-05",
      mimeType: "image/jpeg",
      sizeBytes: 1000,
    });
    expect(meal.status).toBe(403);
    expect((meal.body as { error: { code: string } }).error.code).toBe("HEALTH_CONSENT_REQUIRED");
    const lab = await call("POST", "/api/clients/clientX/lab-results/upload-url", "clientX", {
      testDate: "2026-12-01",
      mimeType: "application/pdf",
      sizeBytes: 1000,
    });
    expect(lab.status).toBe(403);
  });
});
