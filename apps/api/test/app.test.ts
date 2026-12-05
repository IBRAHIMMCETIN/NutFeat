import { CreateFoodInputSchema } from "@nutfeat/shared";
import { describe, expect, it } from "vitest";
import { allRoutes } from "../src/modules/index.js";
import { readJsonBody } from "../src/shared/http/body.js";
import { protectedRoute, publicRoute } from "../src/shared/http/router.js";
import { json } from "../src/shared/http/types.js";
import { bearer, createTestApp, request } from "./helpers.js";

describe("GET /api/health", () => {
  it("token olmadan 200 döner", async () => {
    const { app } = createTestApp();
    const res = await app.handle(request({ path: "/api/health" }));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      status: "ok",
      service: "nutfeat-api",
      version: "0.1.0",
      stage: "test",
      region: "eu-north-1",
      time: "2026-12-05T10:00:00.000Z",
    });
    expect(res.headers).toMatchObject({
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-request-id": "req-1",
    });
  });
});

describe("JWT middleware (GET /api/me)", () => {
  it("token yoksa 401", async () => {
    const { app } = createTestApp();
    const res = await app.handle(request({ path: "/api/me" }));
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: { code: "UNAUTHORIZED", requestId: "req-1" } });
  });

  it("geçersiz token 401 INVALID_TOKEN", async () => {
    const { app } = createTestApp();
    const res = await app.handle(request({ path: "/api/me", headers: { authorization: "Bearer forged" } }));
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: { code: "INVALID_TOKEN" } });
  });

  it("Bearer olmayan şema 401", async () => {
    const { app } = createTestApp();
    const res = await app.handle(request({ path: "/api/me", headers: { authorization: "Basic abc" } }));
    expect(res.status).toBe(401);
  });

  it("rol claim'i olmayan token 403", async () => {
    const { app } = createTestApp();
    const res = await app.handle(request({ path: "/api/me", headers: bearer("noRole") }));
    expect(res.status).toBe(403);
  });

  it("geçerli danışan token'ı kimlik bağlamını döner", async () => {
    const { app } = createTestApp();
    const res = await app.handle(request({ path: "/api/me", headers: bearer("clientX") }));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      sub: "sub-cX",
      role: "CLIENT",
      tenantId: "tenantA",
      clientId: "clientX",
    });
  });

  it("diyetisyen için clientId null döner", async () => {
    const { app } = createTestApp();
    const res = await app.handle(request({ path: "/api/me", headers: bearer("dietitianA") }));
    expect(res.body).toMatchObject({ sub: "sub-dA", role: "DIETITIAN", tenantId: "tenantA", clientId: null });
  });
});

describe("router ve rol kontrolü", () => {
  const routes = [
    ...allRoutes,
    protectedRoute("GET", "/api/dietitian-only", ["DIETITIAN"], async ({ auth }) =>
      json(200, { ok: auth.role }),
    ),
    publicRoute("GET", "/api/boom", async () => {
      throw new Error("db password=hunter2 for ali@example.com");
    }),
    publicRoute("POST", "/api/echo-food", async ({ req }) =>
      json(201, readJsonBody(req, CreateFoodInputSchema)),
    ),
  ];

  it("rolü uymayan kullanıcı 403 alır", async () => {
    const { app } = createTestApp(routes);
    const res = await app.handle(request({ path: "/api/dietitian-only", headers: bearer("clientX") }));
    expect(res.status).toBe(403);
    const ok = await app.handle(request({ path: "/api/dietitian-only", headers: bearer("dietitianA") }));
    expect(ok.status).toBe(200);
  });

  it("bilinmeyen uç 404, yanlış metot 405", async () => {
    const { app } = createTestApp(routes);
    expect((await app.handle(request({ path: "/api/nope" }))).status).toBe(404);
    expect((await app.handle(request({ method: "DELETE", path: "/api/health" }))).status).toBe(405);
  });

  it("beklenmeyen hata 500 döner, iç mesaj istemciye sızmaz ve log maskelenir", async () => {
    const { app, lines } = createTestApp(routes);
    const res = await app.handle(request({ path: "/api/boom" }));
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain("hunter2");
    expect(res.body).toMatchObject({ error: { code: "INTERNAL_ERROR" } });
    const errorLine = lines.find((l) => l.includes("request_failed"));
    expect(errorLine).toBeDefined();
    expect(errorLine).not.toContain("ali@example.com");
  });

  it("geçersiz JSON 400, şema hatası 400 VALIDATION_ERROR", async () => {
    const { app } = createTestApp(routes);
    const headers = { "content-type": "application/json" };
    const bad = await app.handle(
      request({ method: "POST", path: "/api/echo-food", headers, rawBody: "{oops" }),
    );
    expect(bad.status).toBe(400);
    const invalid = await app.handle(
      request({ method: "POST", path: "/api/echo-food", headers, rawBody: JSON.stringify({ name: "" }) }),
    );
    expect(invalid.status).toBe(400);
    expect(invalid.body).toMatchObject({ error: { code: "VALIDATION_ERROR" } });
  });

  it("gövdedeki tenantId şemada olmadığı için ayıklanır", async () => {
    const { app } = createTestApp(routes);
    const res = await app.handle(
      request({
        method: "POST",
        path: "/api/echo-food",
        headers: { "content-type": "application/json" },
        rawBody: JSON.stringify({
          name: "Lor Peyniri",
          per100g: { kcal: 98, protein: 11, carbs: 3.4, fat: 4.3 },
          tenantId: "tenantB",
        }),
      }),
    );
    expect(res.status).toBe(201);
    expect(res.body).not.toHaveProperty("tenantId");
  });

  it("JSON olmayan içerik tipi 415", async () => {
    const { app } = createTestApp(routes);
    const res = await app.handle(
      request({
        method: "POST",
        path: "/api/echo-food",
        headers: { "content-type": "text/plain" },
        rawBody: "x",
      }),
    );
    expect(res.status).toBe(415);
  });

  it("her istek için erişim logu yazılır", async () => {
    const { app, lines } = createTestApp(routes);
    await app.handle(request({ path: "/api/health" }));
    const access = lines.map((l) => JSON.parse(l)).find((l) => l.msg === "request_completed");
    expect(access).toMatchObject({ route: "/api/health", status: 200, requestId: "req-1", level: "info" });
  });
});
