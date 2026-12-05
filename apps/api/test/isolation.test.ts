import { describe, expect, it, vi } from "vitest";
import { claimsToAuthContext } from "../src/shared/auth/authenticate.js";
import { requireTenantScope, resolveClientScope, type ClientDirectory } from "../src/shared/auth/guards.js";
import { createClientDirectory } from "../src/shared/db/client-directory.js";
import { Db } from "../src/shared/db/dynamo.js";
import { AppError } from "../src/shared/errors.js";
import { CLAIMS, fakeDocumentClient } from "./helpers.js";

/** tenantA: clientX, clientY — tenantB: clientZ */
const directory: ClientDirectory = {
  clientBelongsToTenant: async (tenantId, clientId) =>
    (tenantId === "tenantA" && ["clientX", "clientY"].includes(clientId)) ||
    (tenantId === "tenantB" && clientId === "clientZ"),
};

const ctx = (name: keyof typeof CLAIMS) => claimsToAuthContext(CLAIMS[name]);

async function expectStatus(promise: Promise<unknown>, status: number) {
  await expect(promise).rejects.toBeInstanceOf(AppError);
  await expect(promise).rejects.toMatchObject({ status });
}

describe("claimsToAuthContext", () => {
  it("rol ve kiracıyı yalnızca custom claim'lerden okur", () => {
    expect(ctx("dietitianA")).toEqual({ role: "DIETITIAN", sub: "sub-dA", tenantId: "tenantA" });
    expect(ctx("clientX")).toEqual({
      role: "CLIENT",
      sub: "sub-cX",
      tenantId: "tenantA",
      clientId: "clientX",
    });
  });

  it("diyetisyen token'ındaki clientId yok sayılır", () => {
    const auth = claimsToAuthContext({ ...CLAIMS.dietitianA, "custom:clientId": "clientZ" });
    expect(auth).not.toHaveProperty("clientId");
  });

  it("clientId'siz danışan token'ı ve bilinmeyen rol reddedilir", () => {
    expect(() =>
      claimsToAuthContext({ sub: "s", "custom:role": "CLIENT", "custom:tenantId": "tenantA" }),
    ).toThrow(AppError);
    expect(() =>
      claimsToAuthContext({ sub: "s", "custom:role": "SUPERUSER", "custom:tenantId": "t" }),
    ).toThrow(AppError);
    expect(() => claimsToAuthContext({ sub: "s", "custom:role": "DIETITIAN" })).toThrow(AppError);
  });

  it("anahtar ayırıcı (#) içeren kiracı kimliği reddedilir", () => {
    expect(() =>
      claimsToAuthContext({ sub: "s", "custom:role": "DIETITIAN", "custom:tenantId": "tenantA#CLIENT" }),
    ).toThrow(AppError);
  });
});

describe("resolveClientScope — danışan izolasyonu", () => {
  it("X danışanı kendi verisine erişir", async () => {
    await expect(resolveClientScope(ctx("clientX"), "clientX", directory)).resolves.toEqual({
      tenantId: "tenantA",
      clientId: "clientX",
    });
  });

  it("X danışanı Y danışanının verisine erişemez (403)", async () => {
    await expectStatus(resolveClientScope(ctx("clientX"), "clientY", directory), 403);
  });

  it("danışan için kiracı her zaman JWT'den gelir", async () => {
    const scope = await resolveClientScope(ctx("clientX"), "clientX", directory);
    expect(scope.tenantId).toBe("tenantA");
  });
});

describe("resolveClientScope — kiracı izolasyonu", () => {
  it("A diyetisyeni kendi danışanına erişir", async () => {
    await expect(resolveClientScope(ctx("dietitianA"), "clientY", directory)).resolves.toEqual({
      tenantId: "tenantA",
      clientId: "clientY",
    });
  });

  it("A diyetisyeni B diyetisyeninin danışanına erişemez (403)", async () => {
    await expectStatus(resolveClientScope(ctx("dietitianA"), "clientZ", directory), 403);
  });

  it("B diyetisyeni A'nın danışanına erişemez (403)", async () => {
    await expectStatus(resolveClientScope(ctx("dietitianB"), "clientX", directory), 403);
  });

  it("platform yöneticisi danışan sağlık verisine erişemez (403)", async () => {
    await expectStatus(resolveClientScope(ctx("admin"), "clientX", directory), 403);
  });

  it("geçersiz danışan kimliği 400", async () => {
    await expectStatus(resolveClientScope(ctx("dietitianA"), "clientX#2026-12-05", directory), 400);
  });
});

describe("requireTenantScope", () => {
  it("yalnızca diyetisyen kendi kiracı kapsamını alır", () => {
    expect(requireTenantScope(ctx("dietitianA"))).toBe("tenantA");
    expect(() => requireTenantScope(ctx("clientX"))).toThrow(AppError);
    expect(() => requireTenantScope(ctx("admin"))).toThrow(AppError);
  });
});

describe("createClientDirectory", () => {
  it("JWT kiracısının bölümünde danışan kaydını arar", async () => {
    const { client, send } = fakeDocumentClient(() => ({ Item: { PK: "TENANT#tenantA" } }));
    const dir = createClientDirectory(new Db(client, "nutfeat-test"));
    await expect(dir.clientBelongsToTenant("tenantA", "clientX")).resolves.toBe(true);
    const input = (send.mock.calls[0]?.[0] as { input: Record<string, unknown> }).input;
    expect(input).toMatchObject({
      TableName: "nutfeat-test",
      Key: { PK: "TENANT#tenantA", SK: "CLIENT#clientX" },
    });
  });

  it("kayıt yoksa false", async () => {
    const send = vi.fn(async () => ({}));
    const dir = createClientDirectory(new Db({ send } as never, "t"));
    await expect(dir.clientBelongsToTenant("tenantB", "clientX")).resolves.toBe(false);
  });
});
