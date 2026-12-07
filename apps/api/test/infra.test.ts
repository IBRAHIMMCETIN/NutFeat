import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/shared/config.js";
import { decodeCursor, encodeCursor } from "../src/shared/db/cursor.js";
import { Db } from "../src/shared/db/dynamo.js";
import { AppError, toAppError } from "../src/shared/errors.js";
import { fromApiGatewayEvent, toApiGatewayResult } from "../src/shared/http/lambda-adapter.js";
import { Router, publicRoute } from "../src/shared/http/router.js";
import { json } from "../src/shared/http/types.js";
import { MASK, createLogger, maskPii } from "../src/shared/logger.js";
import { MediaStorage, assertKeyBelongsToClient, mediaKeys } from "../src/shared/s3/media.js";
import { fakeDocumentClient, fakeS3 } from "./helpers.js";

const inputOf = (send: { mock: { calls: unknown[][] } }, i = 0) =>
  (send.mock.calls[i]?.[0] as { input: Record<string, unknown> }).input;

describe("config", () => {
  const env = {
    TABLE_NAME: "nutfeat-dev",
    MEDIA_BUCKET: "nutfeat-media-dev-204957732942",
    COGNITO_USER_POOL_ID: "eu-north-1_BzVjWEggh",
    COGNITO_APP_CLIENT_ID: "2c86flhtogiu2oh4tjl5sie7pg",
  };

  it("ortam değişkenlerinden dev yapılandırmasını okur", () => {
    expect(loadConfig(env)).toMatchObject({
      stage: "dev",
      region: "eu-north-1",
      tableName: "nutfeat-dev",
      cognito: { tokenUse: "id" },
      logLevel: "info",
    });
  });

  it("eu-north-1 dışındaki bölgeyi reddeder (tek bölge kuralı)", () => {
    expect(() => loadConfig({ ...env, AWS_REGION: "eu-central-1" })).toThrow(/region/);
  });

  it("eksik değişkenleri adıyla bildirir", () => {
    expect(() => loadConfig({})).toThrow(/tableName/);
  });
});

describe("toAppError", () => {
  const awsError = (name: string, extra: Record<string, unknown> = {}) =>
    Object.assign(new Error(name), { name, ...extra });

  it("AWS SDK hatalarını anlamlı HTTP kodlarına çevirir", () => {
    expect(toAppError(awsError("ConditionalCheckFailedException")).status).toBe(409);
    expect(
      toAppError(
        awsError("TransactionCanceledException", {
          CancellationReasons: [{ Code: "ConditionalCheckFailed" }],
        }),
      ).code,
    ).toBe("CONFLICT");
    expect(
      toAppError(awsError("TransactionCanceledException", { CancellationReasons: [{ Code: "None" }] })).code,
    ).toBe("TRANSACTION_CONFLICT");
    expect(toAppError(awsError("ProvisionedThroughputExceededException")).status).toBe(503);
    expect(toAppError(awsError("NoSuchKey")).status).toBe(404);
  });

  it("bilinmeyen hatalar 500 olur ve dışarı gösterilmez", () => {
    const err = toAppError(new Error("secret detail"));
    expect(err.status).toBe(500);
    expect(err.message).not.toContain("secret");
    expect(err.expose).toBe(false);
  });

  it("AppError aynen korunur", () => {
    const e = new AppError(422, "X", "y");
    expect(toAppError(e)).toBe(e);
  });
});

describe("PII-maskeli logger", () => {
  it("hassas alanları ve serbest metindeki PII'yi maskeler", () => {
    const masked = maskPii({
      email: "ayse@example.com",
      fullName: "Ayşe Yılmaz",
      dietitianComment: "Harika öğün",
      expo_push_token: "ExponentPushToken[abc]",
      nested: { phone: "+90 532 000 00 00", count: 3 },
      msg: "kullanıcı ayse@example.com aradı +90 532 111 22 33, tarih 2026-12-05",
      link: "https://b.s3.eu-north-1.amazonaws.com/k?X-Amz-Signature=abc&X-Amz-Expires=60",
      authHeader: "Bearer eyJhbGciOi.payload.sig",
    }) as Record<string, unknown>;

    expect(masked.email).toBe(MASK);
    expect(masked.fullName).toBe(MASK);
    expect(masked.dietitianComment).toBe(MASK);
    expect(masked.expo_push_token).toBe(MASK);
    expect(masked.nested).toEqual({ phone: MASK, count: 3 });
    expect(masked.msg).toBe("kullanıcı [email] aradı [phone], tarih 2026-12-05");
    expect(masked.link).toBe("[presigned-url]");
    expect(masked.authHeader).toBe("Bearer ***");
  });

  it("döngüsel referanslarda çökmez", () => {
    const a: Record<string, unknown> = { id: 1 };
    a.self = a;
    expect(maskPii(a)).toEqual({ id: 1, self: "[circular]" });
  });

  it("seviye filtresi uygular ve yapısal JSON yazar", () => {
    const lines: string[] = [];
    const log = createLogger({ level: "warn", sink: (l) => lines.push(l), bindings: { service: "t" } });
    log.info("skip");
    log.child({ requestId: "r1" }).warn("kept", { email: "x@y.com" });
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0] ?? "{}")).toMatchObject({
      level: "warn",
      msg: "kept",
      service: "t",
      requestId: "r1",
      email: MASK,
    });
  });
});

describe("Router", () => {
  const router = new Router([
    publicRoute("GET", "/api/clients/:clientId/days/:date", async () => json(200, {})),
    publicRoute("POST", "/api/clients/:clientId/days/:date", async () => json(201, {})),
  ]);

  it("path parametrelerini çözer, sondaki / işaretini kabul eder", () => {
    const m = router.match("GET", "/api/clients/c%2D1/days/2026-12-05/");
    expect(m).toMatchObject({ kind: "found", params: { clientId: "c-1", date: "2026-12-05" } });
  });

  it("metot uymazsa 405 sonucu, path uymazsa 404 sonucu verir", () => {
    expect(router.match("DELETE", "/api/clients/c1/days/2026-12-05").kind).toBe("method_not_allowed");
    expect(router.match("GET", "/api/clients/c1").kind).toBe("not_found");
  });

  it("yinelenen rotayı reddeder", () => {
    expect(() =>
      router.add(publicRoute("GET", "/api/clients/:clientId/days/:date", async () => json(200, {}))),
    ).toThrow();
  });
});

describe("Lambda adaptörü", () => {
  it("API Gateway v2 olayını çevirir (base64 gövde, küçük harf başlık)", () => {
    const req = fromApiGatewayEvent({
      version: "2.0",
      routeKey: "$default",
      rawPath: "/api/health",
      rawQueryString: "a=1",
      headers: { Authorization: "Bearer t", "Content-Type": "application/json" },
      queryStringParameters: { a: "1" },
      body: Buffer.from('{"x":1}').toString("base64"),
      isBase64Encoded: true,
      requestContext: {
        accountId: "1",
        apiId: "a",
        domainName: "d",
        domainPrefix: "d",
        requestId: "rid",
        routeKey: "$default",
        stage: "$default",
        time: "",
        timeEpoch: 0,
        http: {
          method: "post",
          path: "/api/health",
          protocol: "HTTP/1.1",
          sourceIp: "1.2.3.4",
          userAgent: "ua",
        },
      },
    });
    expect(req).toEqual({
      method: "POST",
      path: "/api/health",
      headers: { authorization: "Bearer t", "content-type": "application/json" },
      query: { a: "1" },
      rawBody: '{"x":1}',
      requestId: "rid",
    });
    expect(toApiGatewayResult({ status: 200, body: { ok: true }, headers: { a: "b" } })).toEqual({
      statusCode: 200,
      headers: { a: "b" },
      body: '{"ok":true}',
    });
  });
});

describe("Db (DynamoDB single-table)", () => {
  it("sorguyu PK + begins_with + Limit ile kurar ve imleç döner", async () => {
    const { client, send } = fakeDocumentClient(() => ({
      Items: [{ PK: "CLIENT#c1", SK: "TANITA#2026-12-01#t1" }],
      LastEvaluatedKey: { PK: "CLIENT#c1", SK: "TANITA#2026-12-01#t1" },
    }));
    const db = new Db(client, "nutfeat-test");
    const page = await db.query({ partition: "CLIENT#c1", sortKey: { beginsWith: "TANITA#" }, limit: 20 });

    expect(inputOf(send)).toMatchObject({
      TableName: "nutfeat-test",
      KeyConditionExpression: "#pk = :pk AND begins_with(#sk, :sk)",
      ExpressionAttributeNames: { "#pk": "PK", "#sk": "SK" },
      ExpressionAttributeValues: { ":pk": "CLIENT#c1", ":sk": "TANITA#" },
      Limit: 20,
    });
    expect(page.items).toHaveLength(1);
    expect(page.nextCursor).toBe(encodeCursor({ PK: "CLIENT#c1", SK: "TANITA#2026-12-01#t1" }));
  });

  it("GSI1 sorgusunda imleci ExclusiveStartKey olarak kullanır", async () => {
    const { client, send } = fakeDocumentClient(() => ({ Items: [] }));
    const db = new Db(client, "nutfeat-test");
    const partition = "TENANT#t1#REVIEW#PENDING_REVIEW";
    const cursor = encodeCursor({ GSI1PK: partition, GSI1SK: "2026-12-05#x", PK: "p", SK: "s" })!;
    const page = await db.query({ index: "GSI1", partition, limit: 50, cursor, scanForward: false });

    expect(inputOf(send)).toMatchObject({
      IndexName: "GSI1",
      ExpressionAttributeNames: { "#pk": "GSI1PK" },
      ExclusiveStartKey: { GSI1PK: partition, GSI1SK: "2026-12-05#x", PK: "p", SK: "s" },
      ScanIndexForward: false,
    });
    expect(page.nextCursor).toBeNull();
  });

  it("başka bölüme ait (kurcalanmış) imleci reddeder", async () => {
    const { client, send } = fakeDocumentClient();
    const db = new Db(client, "t");
    const foreign = encodeCursor({ PK: "CLIENT#other", SK: "x" })!;
    await expect(db.query({ partition: "CLIENT#c1", limit: 10, cursor: foreign })).rejects.toMatchObject({
      status: 400,
      code: "INVALID_CURSOR",
    });
    expect(() => decodeCursor("%%%not-base64", { attr: "PK", value: "x" })).toThrow(AppError);
    expect(send).not.toHaveBeenCalled();
  });

  it("sınırsız veya aşırı büyük sayfa boyutunu reddeder", async () => {
    const db = new Db(fakeDocumentClient().client, "t");
    await expect(db.query({ partition: "p", limit: 0 })).rejects.toThrow(RangeError);
    await expect(db.query({ partition: "p", limit: 1000 })).rejects.toThrow(RangeError);
  });

  it("TransactWriteItems her öğeye tablo adını ekler", async () => {
    const { client, send } = fakeDocumentClient();
    const db = new Db(client, "nutfeat-test");
    await db.transactWrite([
      { Put: { Item: { PK: "CLIENT#c1#2026-12-05", SK: "WATER#1#w1", amountMl: 200 } } },
      {
        Update: {
          Key: { PK: "CLIENT#c1#2026-12-05", SK: "SUMMARY" },
          UpdateExpression: "SET waterConsumedMl = :w",
          ExpressionAttributeValues: { ":w": 200 },
        },
      },
    ]);
    const items = inputOf(send).TransactItems as {
      Put?: { TableName: string };
      Update?: { TableName: string };
    }[];
    expect(items[0]?.Put?.TableName).toBe("nutfeat-test");
    expect(items[1]?.Update?.TableName).toBe("nutfeat-test");
  });

  it("Db sınıfı Scan sunmaz", () => {
    expect("scan" in Db.prototype).toBe(false);
  });
});

describe("Sıfır tam tarama kuralı (statik kontrol)", () => {
  const srcDir = fileURLToPath(new URL("../src", import.meta.url));
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (full.endsWith(".ts")) files.push(full);
    }
  };
  walk(srcDir);

  it.each(files)("%s ScanCommand kullanmaz", (file) => {
    expect(readFileSync(file, "utf8")).not.toMatch(/\bScan(Command|Input)\b|\.scan\(/);
  });
});

describe("MediaStorage (S3 presigned URL)", () => {
  const media = new MediaStorage(fakeS3(), "nutfeat-media-test");
  const key = mediaKeys.labDocument("tA", "cX", "2026-12", "lab1", "pdf");

  it("60 sn geçerli, Content-Type imzalı PUT URL üretir", async () => {
    const res = await media.presignUpload({
      key,
      kind: "LAB_RESULT",
      contentType: "application/pdf",
      contentLength: 1024,
    });
    const url = new URL(res.url);
    expect(url.hostname).toContain("nutfeat-media-test");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("60");
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toContain("content-type");
    expect(res).toMatchObject({ key, expiresIn: 60, headers: { "Content-Type": "application/pdf" } });
  });

  it("MIME ve boyut limitini sunucu tarafında da uygular", async () => {
    await expect(
      media.presignUpload({ key, kind: "MEAL_PHOTO", contentType: "application/pdf", contentLength: 10 }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      media.presignUpload({
        key,
        kind: "LAB_RESULT",
        contentType: "application/pdf",
        contentLength: 16 * 1024 * 1024,
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("tahlil GET URL'i en fazla 5 dk, gelişim fotoğrafı 10 dk, öğün 15 dk", async () => {
    const lab = await media.presignDownload({ key, kind: "LAB_RESULT", expiresIn: 3600 });
    expect(lab.expiresIn).toBe(300);
    expect(new URL(lab.url).searchParams.get("X-Amz-Expires")).toBe("300");
    expect((await media.presignDownload({ key, kind: "PROGRESS_PHOTO", expiresIn: 3600 })).expiresIn).toBe(
      600,
    );
    expect((await media.presignDownload({ key, kind: "MEAL_PHOTO" })).expiresIn).toBe(900);
  });

  it("gelişim fotoğrafı PUT'u 5 dk geçerli ve SSE-S3 (AES256) başlığı imzaya dahil", async () => {
    const up = await media.presignUpload({
      key: mediaKeys.progressPhoto("tA", "cX", "2026-12-05", "FRONT", "p1", "jpg"),
      kind: "PROGRESS_PHOTO",
      contentType: "image/jpeg",
      contentLength: 2048,
    });
    const url = new URL(up.url);
    expect(up.expiresIn).toBe(300);
    expect(url.pathname).toContain("/progress-photos/tA/cX/2026-12-05_FRONT_p1.jpg");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toContain("x-amz-server-side-encryption");
    expect(url.searchParams.get("x-amz-server-side-encryption")).toBeNull();
    expect(up.headers).toEqual({ "Content-Type": "image/jpeg", "x-amz-server-side-encryption": "AES256" });
    // Diğer türler eski davranışını korur (60 sn, SSE başlığı yok).
    const meal = await media.presignUpload({
      key,
      kind: "MEAL_PHOTO",
      contentType: "image/jpeg",
      contentLength: 10,
    });
    expect(meal.expiresIn).toBe(60);
    expect(meal.headers).toEqual({ "Content-Type": "image/jpeg" });
  });

  it("S3 anahtarı spec düzenindedir ve başka danışanın anahtarı reddedilir", () => {
    expect(mediaKeys.mealOriginal("tA", "cX", "2026-12-05", "m1", "jpg")).toBe(
      "tenants/tA/clients/cX/meals/2026-12-05/m1/original.jpg",
    );
    expect(() => assertKeyBelongsToClient(key, "tA", "cX")).not.toThrow();
    expect(() => assertKeyBelongsToClient(key, "tA", "cY")).toThrow(AppError);
    expect(() => assertKeyBelongsToClient("tenants/tA/clients/cX/../cY/x.pdf", "tA", "cX")).toThrow(AppError);
  });
});
