import { S3Client } from "@aws-sdk/client-s3";
import { vi } from "vitest";
import { createApp } from "../src/app.js";
import type { CreateClientUserInput, IdentityProvider } from "../src/shared/auth/identity.js";
import type { JwtClaims, TokenVerifier } from "../src/shared/auth/jwt.js";
import type { AppConfig } from "../src/shared/config.js";
import { Db, type DocumentClientLike } from "../src/shared/db/dynamo.js";
import type { Route } from "../src/shared/http/router.js";
import type { AppDeps, HttpRequest } from "../src/shared/http/types.js";
import { createLogger } from "../src/shared/logger.js";
import { MediaStorage } from "../src/shared/s3/media.js";

export const testConfig: AppConfig = {
  stage: "test",
  region: "eu-north-1",
  tableName: "nutfeat-test",
  mediaBucket: "nutfeat-media-test",
  cognito: { userPoolId: "eu-north-1_TestPool", appClientId: "test-client", tokenUse: "id" },
  logLevel: "debug",
};

/** Token → claims eşlemesiyle çalışan sahte doğrulayıcı; bilinmeyen token reddedilir. */
export function fakeVerifier(tokens: Record<string, JwtClaims>): TokenVerifier {
  return {
    async verify(token) {
      const claims = tokens[token];
      if (!claims) {
        const err = new Error("invalid signature");
        err.name = "JwtInvalidSignatureError";
        throw err;
      }
      return claims;
    },
  };
}

export const CLAIMS = {
  dietitianA: { sub: "sub-dA", "custom:role": "DIETITIAN", "custom:tenantId": "tenantA" },
  dietitianB: { sub: "sub-dB", "custom:role": "DIETITIAN", "custom:tenantId": "tenantB" },
  clientX: {
    sub: "sub-cX",
    "custom:role": "CLIENT",
    "custom:tenantId": "tenantA",
    "custom:clientId": "clientX",
  },
  clientY: {
    sub: "sub-cY",
    "custom:role": "CLIENT",
    "custom:tenantId": "tenantA",
    "custom:clientId": "clientY",
  },
  admin: { sub: "sub-admin", "custom:role": "PLATFORM_ADMIN" },
  noRole: { sub: "sub-norole" },
} satisfies Record<string, JwtClaims>;

export const TOKENS = Object.fromEntries(
  Object.keys(CLAIMS).map((k) => [`token-${k}`, CLAIMS[k as keyof typeof CLAIMS]]),
);

export function fakeDocumentClient(impl?: (command: unknown) => unknown) {
  const send = vi.fn(async (command: unknown) => (impl ? impl(command) : {}));
  return { client: { send } as unknown as DocumentClientLike, send };
}

export const fakeS3 = () =>
  new S3Client({
    region: "eu-north-1",
    credentials: { accessKeyId: "AKIATESTTESTTESTTEST", secretAccessKey: "test-secret" },
  });

export function createTestDeps(overrides: Partial<AppDeps> = {}) {
  const lines: string[] = [];
  const deps: AppDeps = {
    config: testConfig,
    logger: createLogger({ level: "debug", sink: (l) => lines.push(l) }),
    verifier: fakeVerifier(TOKENS),
    db: new Db(fakeDocumentClient().client, testConfig.tableName),
    media: new MediaStorage(fakeS3(), testConfig.mediaBucket),
    identity: fakeIdentity().provider,
    now: () => new Date("2026-12-05T10:00:00.000Z"),
    ...overrides,
  };
  return { deps, lines };
}

export function createTestApp(routes?: Route[], overrides: Partial<AppDeps> = {}) {
  const { deps, lines } = createTestDeps(overrides);
  return { app: createApp(deps, routes), deps, lines };
}

export function request(partial: Partial<HttpRequest> & { path: string }): HttpRequest {
  return {
    method: "GET",
    headers: {},
    query: {},
    rawBody: null,
    requestId: "req-1",
    ...partial,
  };
}

export const bearer = (name: keyof typeof CLAIMS) => ({ authorization: `Bearer token-${name}` });

/** Bellek içi Cognito sahtesi: e-posta benzersizliği ve silme (rollback) kaydı. */
export function fakeIdentity() {
  const users = new Map<string, CreateClientUserInput & { sub: string }>();
  const deleted: string[] = [];
  const enabledChanges: { username: string; enabled: boolean }[] = [];
  let n = 0;
  const provider: IdentityProvider = {
    async createClientUser(input) {
      if (users.has(input.email)) {
        const { AppError } = await import("../src/shared/errors.js");
        throw new AppError(409, "EMAIL_ALREADY_REGISTERED", "Bu e-posta adresiyle kayıtlı bir kullanıcı var");
      }
      const sub = `cognito-sub-${++n}`;
      users.set(input.email, { ...input, sub });
      return { sub, username: input.email };
    },
    async deleteUser(username) {
      deleted.push(username);
      users.delete(username);
    },
    async createDietitianUser(input) {
      if (users.has(input.email)) {
        const { AppError } = await import("../src/shared/errors.js");
        throw new AppError(409, "EMAIL_ALREADY_REGISTERED", "Bu e-posta adresiyle kayıtlı bir kullanıcı var");
      }
      const sub = `cognito-sub-${++n}`;
      users.set(input.email, {
        email: input.email,
        fullName: input.name,
        tenantId: input.tenantId,
        clientId: "",
        sub,
      });
      return { sub, username: input.email };
    },
    async setUserEnabled(username, enabled) {
      enabledChanges.push({ username, enabled });
    },
  };
  return { provider, users, deleted, enabledChanges };
}

/** Sıralı, deterministik kimlik üreteci (id-1, id-2 …). */
export function sequentialIds(prefix = "id") {
  let n = 0;
  return () => `${prefix}-${++n}`;
}
