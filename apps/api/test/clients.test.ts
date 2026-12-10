import { describe, expect, it } from "vitest";
import { Db } from "../src/shared/db/dynamo.js";
import { MemoryDynamo } from "./fakes/memory-dynamo.js";
import { bearer, createTestApp, fakeIdentity, request, sequentialIds } from "./helpers.js";

const targets = { kcal: 1800, protein: 110, carbs: 180, fat: 60, waterMl: 2500 };
const newClient = (email: string) => ({ fullName: "Ayşe Yılmaz", email, targets });

/** tenantA: clientX, clientY — tenantB: clientZ (profiller önceden yüklü). */
function clientItem(tenantId: string, clientId: string, fullName: string) {
  return {
    PK: `TENANT#${tenantId}`,
    SK: `CLIENT#${clientId}`,
    GSI1PK: `CLIENT_USER#sub-${clientId}`,
    GSI1SK: "PROFILE",
    entity: "CLIENT",
    clientId,
    tenantId,
    fullName,
    email: `${clientId}@example.com`,
    targets,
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
  };
}

function setup() {
  const mem = new MemoryDynamo().seed(
    clientItem("tenantA", "clientX", "Ali Demir"),
    clientItem("tenantA", "clientY", "Zeynep Kaya"),
    clientItem("tenantB", "clientZ", "Mert Can"),
    {
      PK: "CLIENT#clientX#2026-12-05",
      SK: "SUMMARY",
      GSI1PK: "TENANT#tenantA#DATE#2026-12-05",
      GSI1SK: "CLIENT#clientX",
      clientId: "clientX",
      adherencePct: 86,
      consumedKcal: 1500,
      targetKcal: 1800,
      loggedMealsCount: 4,
      plannedMealsCount: 5,
      waterConsumedMl: 2000,
      waterTargetMl: 2500,
      waterCompletionPct: 80,
      sleepDurationHours: 7.5,
      sleepQuality: 4,
      supplementsTakenCount: 1,
      supplementsPlannedCount: 2,
    },
  );
  const identity = fakeIdentity();
  const { app } = createTestApp(undefined, {
    db: new Db(mem.client, "nutfeat-test"),
    identity: identity.provider,
    newId: sequentialIds("client"),
  });
  return { app, mem, identity };
}

const post = (path: string, body: unknown, who: Parameters<typeof bearer>[0], method = "POST") =>
  request({
    method,
    path,
    headers: { ...bearer(who), "content-type": "application/json" },
    rawBody: JSON.stringify(body),
  });

describe("POST /api/clients", () => {
  it("Cognito'da CLIENT kullanıcısı ve DynamoDB profili oluşturur; kiracı JWT'den gelir", async () => {
    const { app, mem, identity } = setup();
    const res = await app.handle(
      post("/api/clients", { ...newClient("Yeni@Example.com"), tenantId: "tenantB" }, "dietitianA"),
    );
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      clientId: "client-1",
      tenantId: "tenantA",
      status: "INVITED",
      email: "yeni@example.com",
    });
    expect(identity.users.get("yeni@example.com")).toMatchObject({
      tenantId: "tenantA",
      clientId: "client-1",
    });
    expect(mem.getItem("TENANT#tenantA", "CLIENT#client-1")).toMatchObject({
      GSI1PK: "CLIENT_USER#cognito-sub-1",
      GSI1SK: "PROFILE",
      cognitoSub: "cognito-sub-1",
    });
  });

  it("aynı e-posta ikinci kez 409", async () => {
    const { app } = setup();
    await app.handle(post("/api/clients", newClient("a@b.com"), "dietitianA"));
    const res = await app.handle(post("/api/clients", newClient("a@b.com"), "dietitianA"));
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ error: { code: "EMAIL_ALREADY_REGISTERED" } });
  });

  it("DynamoDB yazımı başarısız olursa Cognito kullanıcısı geri alınır", async () => {
    const { app, mem, identity } = setup();
    mem.failNext = {
      command: "PutCommand",
      error: Object.assign(new Error("boom"), { name: "InternalServerError" }),
    };
    const res = await app.handle(post("/api/clients", newClient("rollback@example.com"), "dietitianA"));
    expect(res.status).toBe(500);
    expect(identity.deleted).toEqual(["rollback@example.com"]);
    expect(identity.users.has("rollback@example.com")).toBe(false);
  });

  it("danışan ve yönetici danışan oluşturamaz (403); geçersiz gövde 400", async () => {
    const { app } = setup();
    expect((await app.handle(post("/api/clients", newClient("x@y.com"), "clientX"))).status).toBe(403);
    expect((await app.handle(post("/api/clients", newClient("x@y.com"), "admin"))).status).toBe(403);
    expect((await app.handle(post("/api/clients", { fullName: "A" }, "dietitianA"))).status).toBe(400);
  });
});

describe("GET /api/clients", () => {
  it("yalnızca kendi kiracısının danışanlarını ve günlük özetini döner", async () => {
    const { app } = setup();
    const res = await app.handle(request({ path: "/api/clients", headers: bearer("dietitianA") }));
    expect(res.status).toBe(200);
    const body = res.body as {
      date: string;
      items: { clientId: string; day: { adherencePct: number } | null }[];
    };
    expect(body.date).toBe("2026-12-05");
    expect(body.items.map((i) => i.clientId).sort()).toEqual(["clientX", "clientY"]);
    expect(body.items.find((i) => i.clientId === "clientX")?.day).toMatchObject({
      adherencePct: 86,
      waterCompletionPct: 80,
    });
    expect(body.items.find((i) => i.clientId === "clientY")?.day).toBeNull();
  });

  it("include=insights: güncel kilo ve son 7 günün en yeni aktivitesi eklenir", async () => {
    const { app, mem } = setup();
    mem.seed(
      { PK: "CLIENT#clientX", SK: "TANITA#2026-11-20T08:00:00.000Z#m1", weightKg: 82.4 },
      { PK: "CLIENT#clientX", SK: "TANITA#2026-12-03T08:00:00.000Z#m2", weightKg: 80.1 },
      {
        PK: "CLIENT#clientX#2026-12-03",
        SK: "SUMMARY",
        clientId: "clientX",
        updatedAt: "2026-12-03T19:00:00.000Z",
      },
      {
        PK: "CLIENT#clientX#2026-12-04",
        SK: "SUMMARY",
        clientId: "clientX",
        updatedAt: "2026-12-04T21:15:00.000Z",
      },
    );
    const plain = await app.handle(request({ path: "/api/clients", headers: bearer("dietitianA") }));
    expect((plain.body as { items: { insights?: unknown }[] }).items[0]?.insights).toBeUndefined();

    const res = await app.handle(
      request({ path: "/api/clients", query: { include: "insights" }, headers: bearer("dietitianA") }),
    );
    expect(res.status).toBe(200);
    const items = (res.body as { items: { clientId: string; insights: unknown }[] }).items;
    expect(items.find((i) => i.clientId === "clientX")?.insights).toEqual({
      latestWeightKg: 80.1,
      lastActivityAt: "2026-12-04T21:15:00.000Z",
    });
    expect(items.find((i) => i.clientId === "clientY")?.insights).toEqual({
      latestWeightKg: null,
      lastActivityAt: null,
    });
  });

  it("B diyetisyeni A'nın danışanlarını görmez", async () => {
    const { app } = setup();
    const res = await app.handle(request({ path: "/api/clients", headers: bearer("dietitianB") }));
    expect((res.body as { items: { clientId: string }[] }).items.map((i) => i.clientId)).toEqual(["clientZ"]);
  });

  it("danışan listeye erişemez (403)", async () => {
    const { app } = setup();
    expect((await app.handle(request({ path: "/api/clients", headers: bearer("clientX") }))).status).toBe(
      403,
    );
  });
});

describe("GET /api/clients/:clientId", () => {
  it("kendi kiracısındaki danışanı döner", async () => {
    const { app } = setup();
    const res = await app.handle(request({ path: "/api/clients/clientX", headers: bearer("dietitianA") }));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ clientId: "clientX", fullName: "Ali Demir" });
    expect(res.body).not.toHaveProperty("PK");
    expect(res.body).not.toHaveProperty("cognitoSub");
  });

  it("A diyetisyeni B'nin danışanına erişemez (403)", async () => {
    const { app } = setup();
    expect(
      (await app.handle(request({ path: "/api/clients/clientZ", headers: bearer("dietitianA") }))).status,
    ).toBe(403);
  });

  it("danışan yalnızca kendi profilini okur; başka danışanı okuyamaz (403)", async () => {
    const { app } = setup();
    expect(
      (await app.handle(request({ path: "/api/clients/clientX", headers: bearer("clientX") }))).status,
    ).toBe(200);
    expect(
      (await app.handle(request({ path: "/api/clients/clientY", headers: bearer("clientX") }))).status,
    ).toBe(403);
  });
});

describe("PATCH /api/clients/:clientId/profile", () => {
  const demo = {
    gender: "FEMALE",
    birthDate: "1990-06-15",
    heightCm: 165,
    activityLevel: "MODERATE",
    goal: "FAT_LOSS",
  };

  it("diyetisyen demografik & hedef alanlarını günceller", async () => {
    const { app, mem } = setup();
    const res = await app.handle(post("/api/clients/clientX/profile", demo, "dietitianA", "PATCH"));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject(demo);
    expect(mem.getItem("TENANT#tenantA", "CLIENT#clientX")).toMatchObject({
      ...demo,
      targets,
      updatedAt: "2026-12-05T10:00:00.000Z",
    });
  });

  it("danışan kendi profilini günceller; null alanı kaldırır", async () => {
    const { app, mem } = setup();
    await app.handle(post("/api/clients/clientX/profile", demo, "clientX", "PATCH"));
    const res = await app.handle(
      post("/api/clients/clientX/profile", { goal: "MUSCLE_GAIN", heightCm: null }, "clientX", "PATCH"),
    );
    expect(res.status).toBe(200);
    const item = mem.getItem("TENANT#tenantA", "CLIENT#clientX");
    expect(item).toMatchObject({ goal: "MUSCLE_GAIN", gender: "FEMALE" });
    expect(item).not.toHaveProperty("heightCm");
  });

  it("danışan başkasının, diyetisyen başka kiracının profilini güncelleyemez (403)", async () => {
    const { app, mem } = setup();
    expect((await app.handle(post("/api/clients/clientY/profile", demo, "clientX", "PATCH"))).status).toBe(
      403,
    );
    expect((await app.handle(post("/api/clients/clientX/profile", demo, "dietitianB", "PATCH"))).status).toBe(
      403,
    );
    expect(mem.getItem("TENANT#tenantA", "CLIENT#clientY")).not.toHaveProperty("goal");
  });

  it("geçersiz gövde 400; hedefler/kiracı alanları bu uçtan değiştirilemez", async () => {
    const { app, mem } = setup();
    expect((await app.handle(post("/api/clients/clientX/profile", {}, "clientX", "PATCH"))).status).toBe(400);
    expect(
      (await app.handle(post("/api/clients/clientX/profile", { goal: "BULK" }, "clientX", "PATCH"))).status,
    ).toBe(400);
    await app.handle(
      post(
        "/api/clients/clientX/profile",
        { goal: "FAT_LOSS", tenantId: "tenantB", targets: {} },
        "clientX",
        "PATCH",
      ),
    );
    expect(mem.getItem("TENANT#tenantA", "CLIENT#clientX")).toMatchObject({ tenantId: "tenantA", targets });
  });
});

describe("PATCH /api/clients/:clientId/profile — genişletilmiş alanlar", () => {
  it("ad, başlangıç/hedef kilo, anamnez ve su/adım hedefleri kaydedilir; diğer hedefler korunur", async () => {
    const { app, mem } = setup();
    const res = await app.handle(
      post(
        "/api/clients/clientX/profile",
        {
          fullName: "Ali Demir Yeni",
          startWeightKg: 92,
          targetWeightKg: 78,
          medicalNotes: "Hipotiroidi, levotiroksin",
          dailyWaterMl: 3000,
          dailySteps: 10000,
        },
        "dietitianA",
        "PATCH",
      ),
    );
    expect(res.status).toBe(200);
    const item = mem.getItem("TENANT#tenantA", "CLIENT#clientX");
    expect(item).toMatchObject({
      fullName: "Ali Demir Yeni",
      startWeightKg: 92,
      targetWeightKg: 78,
      medicalNotes: "Hipotiroidi, levotiroksin",
      targets: { ...targets, waterMl: 3000, steps: 10000 },
    });
    expect(item).not.toHaveProperty("dailyWaterMl");
  });

  it("danışan kendi bilgilerini düzenler; boş anamnez kaldırılır, aralık dışı değer 400", async () => {
    const { app, mem } = setup();
    await app.handle(post("/api/clients/clientX/profile", { medicalNotes: "Astım" }, "clientX", "PATCH"));
    await app.handle(post("/api/clients/clientX/profile", { medicalNotes: "" }, "clientX", "PATCH"));
    expect(mem.getItem("TENANT#tenantA", "CLIENT#clientX")).not.toHaveProperty("medicalNotes");
    expect(
      (await app.handle(post("/api/clients/clientX/profile", { dailyWaterMl: 50 }, "clientX", "PATCH")))
        .status,
    ).toBe(400);
    expect(
      (await app.handle(post("/api/clients/clientX/profile", { fullName: " " }, "clientX", "PATCH"))).status,
    ).toBe(400);
  });
});

describe("GET /api/clients/:clientId/clinical-targets", () => {
  it("profil eksikse eksik alanları döner", async () => {
    const { app } = setup();
    const res = await app.handle(
      request({ path: "/api/clients/clientX/clinical-targets", headers: bearer("dietitianA") }),
    );
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      referenceDate: "2026-12-05",
      measurement: null,
      result: { ok: false, missing: expect.arrayContaining(["weightKg", "goal"]) },
    });
  });

  it("güncel Tanita yağ oranıyla Katch-McArdle hesaplar; başka kiracı 403", async () => {
    const { app, mem } = setup();
    mem.seed({
      PK: "CLIENT#clientX",
      SK: "TANITA#2026-12-01#m1",
      entity: "BODY_MEASUREMENT",
      measurementId: "m1",
      clientId: "clientX",
      tenantId: "tenantA",
      source: "TANITA",
      measuredAt: "2026-12-01",
      weightKg: 90,
      bodyFatPct: 25,
      muscleMassKg: 64,
      createdAt: "2026-12-01T09:00:00.000Z",
    });
    await app.handle(
      post(
        "/api/clients/clientX/profile",
        { activityLevel: "ACTIVE", goal: "FAT_LOSS" },
        "dietitianA",
        "PATCH",
      ),
    );
    const res = await app.handle(
      request({ path: "/api/clients/clientX/clinical-targets", headers: bearer("clientX") }),
    );
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      measurement: { measuredAt: "2026-12-01", weightKg: 90, bodyFatPct: 25 },
      result: { ok: true, targets: { formula: "KATCH_MCARDLE", bmrKcal: 1828, targetKcal: 2653 } },
    });
    expect(
      (
        await app.handle(
          request({ path: "/api/clients/clientX/clinical-targets", headers: bearer("dietitianB") }),
        )
      ).status,
    ).toBe(403);
  });
});

describe("PATCH /api/clients/:clientId/targets", () => {
  it("yalnızca gönderilen hedefleri günceller", async () => {
    const { app, mem } = setup();
    const res = await app.handle(
      post("/api/clients/clientX/targets", { waterMl: 3000, kcal: 1700 }, "dietitianA", "PATCH"),
    );
    expect(res.status).toBe(200);
    expect((res.body as { targets: unknown }).targets).toEqual({ ...targets, waterMl: 3000, kcal: 1700 });
    expect(mem.getItem("TENANT#tenantA", "CLIENT#clientX")).toMatchObject({
      updatedAt: "2026-12-05T10:00:00.000Z",
    });
  });

  it("başka kiracının danışanını güncelleyemez (403) ve kayıt değişmez", async () => {
    const { app, mem } = setup();
    const res = await app.handle(post("/api/clients/clientX/targets", { waterMl: 1 }, "dietitianB", "PATCH"));
    expect(res.status).toBe(403);
    expect((mem.getItem("TENANT#tenantA", "CLIENT#clientX")?.targets as { waterMl: number }).waterMl).toBe(
      2500,
    );
  });

  it("danışan kendi hedefini değiştiremez (403); boş gövde 400", async () => {
    const { app } = setup();
    expect(
      (await app.handle(post("/api/clients/clientX/targets", { kcal: 5000 }, "clientX", "PATCH"))).status,
    ).toBe(403);
    expect((await app.handle(post("/api/clients/clientX/targets", {}, "dietitianA", "PATCH"))).status).toBe(
      400,
    );
  });
});

describe("GET /api/me", () => {
  it("danışana kendi profilini ve KVKK onay gereksinimini döner", async () => {
    const { app } = setup();
    const res = await app.handle(request({ path: "/api/me", headers: bearer("clientX") }));
    expect(res.body).toMatchObject({
      role: "CLIENT",
      clientId: "clientX",
      profile: { fullName: "Ali Demir" },
      kvkkConsentRequired: true,
    });
  });

  it("diyetisyenin kiracı profili yoksa null döner", async () => {
    const { app } = setup();
    const res = await app.handle(request({ path: "/api/me", headers: bearer("dietitianA") }));
    expect(res.body).toMatchObject({
      role: "DIETITIAN",
      tenantId: "tenantA",
      displayName: null,
      profile: null,
    });
  });

  it("profil güncellemesinden sonra token yerine veritabanındaki görünen adı döner", async () => {
    const { app, mem } = setup();
    mem.seed({ PK: "TENANT#tenantA", SK: "PROFILE", entity: "TENANT", name: "Eski Ad", title: "Dyt." });
    const patch = await app.handle(
      post("/api/me/profile", { name: "Dyt. Yeni Ad", clinicName: "Işık Klinik" }, "dietitianA", "PATCH"),
    );
    expect(patch.status).toBe(200);
    expect(patch.body).toMatchObject({ name: "Dyt. Yeni Ad", title: "Dyt.", clinicName: "Işık Klinik" });

    const res = await app.handle(request({ path: "/api/me", headers: bearer("dietitianA") }));
    expect(res.body).toMatchObject({
      displayName: "Dyt. Yeni Ad",
      profile: { name: "Dyt. Yeni Ad", title: "Dyt.", clinicName: "Işık Klinik" },
    });
  });

  it("danışanın görünen adı profildeki fullName'dir", async () => {
    const { app } = setup();
    const res = await app.handle(request({ path: "/api/me", headers: bearer("clientX") }));
    expect(res.body).toMatchObject({ displayName: "Ali Demir" });
  });
});

describe("Beslenme tercihleri, alerjenler ve tüketilmeyen besinler", () => {
  const diet = {
    dietaryPreferences: ["VEGETARIAN", "GLUTEN_FREE"],
    allergens: ["MILK_LACTOSE", "SESAME"],
    dislikedFoods: ["Brokoli", "  brokoli ", "Ciğer"],
    dietaryNotes: "Akşam öğününde hafif tercih ediyor",
  };

  it("danışan kayıt (POST /api/clients) sırasında girilen beslenme bilgilerini saklar", async () => {
    const { app, mem } = setup();
    const res = await app.handle(
      post(
        "/api/clients",
        { ...newClient("diet@example.com"), allergens: ["EGG"], dislikedFoods: ["Tarçın"] },
        "dietitianA",
      ),
    );
    expect(res.status).toBe(201);
    const clientId = (res.body as { clientId: string }).clientId;
    expect(mem.getItem("TENANT#tenantA", `CLIENT#${clientId}`)).toMatchObject({
      allergens: ["EGG"],
      dislikedFoods: ["Tarçın"],
    });
    // Diyetisyenin girdiği bilgi danışanın ilk kurulum adımını tamamlamaz.
    expect(mem.getItem("TENANT#tenantA", `CLIENT#${clientId}`)).not.toHaveProperty("dietaryCompletedAt");
  });

  it("kayıtta geçersiz alerjen kodu 400 döner", async () => {
    const { app } = setup();
    const res = await app.handle(
      post("/api/clients", { ...newClient("bad@example.com"), allergens: ["PEANUTS"] }, "dietitianA"),
    );
    expect(res.status).toBe(400);
  });

  it("danışan kendi tercihlerini kaydeder; tekrarlar ayıklanır, ilk kurulum tamamlanır", async () => {
    const { app, mem } = setup();
    const before = await app.handle(request({ path: "/api/me", headers: bearer("clientX") }));
    expect(before.body).toMatchObject({ dietaryOnboardingRequired: true });

    const res = await app.handle(post("/api/clients/clientX/profile", diet, "clientX", "PATCH"));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      dietaryPreferences: ["VEGETARIAN", "GLUTEN_FREE"],
      allergens: ["MILK_LACTOSE", "SESAME"],
      dislikedFoods: ["Brokoli", "Ciğer"],
      dietaryNotes: "Akşam öğününde hafif tercih ediyor",
      dietaryCompletedAt: "2026-12-05T10:00:00.000Z",
    });
    expect(mem.getItem("TENANT#tenantA", "CLIENT#clientX")).toMatchObject({
      dislikedFoods: ["Brokoli", "Ciğer"],
    });

    const after = await app.handle(request({ path: "/api/me", headers: bearer("clientX") }));
    expect(after.body).toMatchObject({ dietaryOnboardingRequired: false });
  });

  it("boş dizi seçimi temizler, boş/null not kaldırılır", async () => {
    const { app, mem } = setup();
    await app.handle(post("/api/clients/clientX/profile", diet, "clientX", "PATCH"));
    const res = await app.handle(
      post("/api/clients/clientX/profile", { allergens: [], dietaryNotes: "" }, "clientX", "PATCH"),
    );
    expect(res.status).toBe(200);
    const item = mem.getItem("TENANT#tenantA", "CLIENT#clientX");
    expect(item).toMatchObject({ allergens: [], dietaryPreferences: ["VEGETARIAN", "GLUTEN_FREE"] });
    expect(item).not.toHaveProperty("dietaryNotes");
  });

  it("diyetisyen günceller ama danışanın ilk kurulum adımını tamamlamaz", async () => {
    const { app, mem } = setup();
    const res = await app.handle(
      post("/api/clients/clientX/profile", { allergens: ["SOY"] }, "dietitianA", "PATCH"),
    );
    expect(res.status).toBe(200);
    expect(mem.getItem("TENANT#tenantA", "CLIENT#clientX")).not.toHaveProperty("dietaryCompletedAt");
  });

  it("geçersiz değerler 400; başka danışan/kiracı 403", async () => {
    const { app } = setup();
    for (const body of [
      { dietaryPreferences: ["CARNIVORE"] },
      { allergens: "MILK_LACTOSE" },
      { dislikedFoods: [""] },
      { dislikedFoods: Array.from({ length: 31 }, (_, i) => `B${i}`) },
      { dietaryNotes: "x".repeat(501) },
    ]) {
      expect((await app.handle(post("/api/clients/clientX/profile", body, "clientX", "PATCH"))).status).toBe(
        400,
      );
    }
    expect(
      (await app.handle(post("/api/clients/clientY/profile", { allergens: ["EGG"] }, "clientX", "PATCH")))
        .status,
    ).toBe(403);
    expect(
      (await app.handle(post("/api/clients/clientX/profile", { allergens: ["EGG"] }, "dietitianB", "PATCH")))
        .status,
    ).toBe(403);
  });

  it("diyetisyenin danışan detay ve liste yanıtlarında alanlar eksiksiz döner", async () => {
    const { app } = setup();
    await app.handle(post("/api/clients/clientX/profile", diet, "clientX", "PATCH"));
    const expected = {
      dietaryPreferences: ["VEGETARIAN", "GLUTEN_FREE"],
      allergens: ["MILK_LACTOSE", "SESAME"],
      dislikedFoods: ["Brokoli", "Ciğer"],
      dietaryNotes: "Akşam öğününde hafif tercih ediyor",
    };
    const detail = await app.handle(request({ path: "/api/clients/clientX", headers: bearer("dietitianA") }));
    expect(detail.body).toMatchObject(expected);
    const list = await app.handle(request({ path: "/api/clients", headers: bearer("dietitianA") }));
    const items = (list.body as { items: { clientId: string }[] }).items;
    expect(items.find((c) => c.clientId === "clientX")).toMatchObject(expected);
  });
});
