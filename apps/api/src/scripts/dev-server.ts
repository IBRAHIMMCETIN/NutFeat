/**
 * Yerel geliştirme sunucusu: Lambda ile aynı `createApp` çekirdeğini Node HTTP üzerinden sunar.
 * Gerçek dev kaynaklarını (DynamoDB nutfeat-dev, Cognito) kullanır; AWS_PROFILE=nutfeat ile çalıştırın.
 *
 *   $env:AWS_PROFILE='nutfeat'; pnpm --filter @nutfeat/api dev
 *
 * Web paneli Vite proxy'si (`/api` → http://localhost:3001) ile bu sunucuya bağlanır.
 */
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { createApp } from "../app.js";
import { createDefaultDeps } from "../handlers/api.js";

const port = Number(process.env.PORT ?? 3001);
const app = createApp(
  createDefaultDeps({
    NUTFEAT_STAGE: "dev",
    AWS_REGION: "eu-north-1",
    TABLE_NAME: "nutfeat-dev",
    MEDIA_BUCKET: "nutfeat-media-dev-204957732942",
    COGNITO_USER_POOL_ID: "eu-north-1_BzVjWEggh",
    COGNITO_APP_CLIENT_ID: "2c86flhtogiu2oh4tjl5sie7pg",
    LOG_LEVEL: "debug",
    ...process.env,
  }),
);

/**
 * Yalnızca yerel geliştirme için CORS: Expo web (http://localhost:8081) ve LAN'daki cihazlar API'ye
 * doğrudan istek atar. Üretimde CORS'u API Gateway yönetir.
 */
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?$/;

createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && LOCAL_ORIGIN.test(origin)) {
    res.setHeader("access-control-allow-origin", origin);
    res.setHeader("access-control-allow-headers", "authorization, content-type");
    res.setHeader("access-control-allow-methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader("vary", "origin");
  }
  if (req.method === "OPTIONS") {
    res.writeHead(204).end();
    return;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const url = new URL(req.url ?? "/", `http://localhost:${port}`);
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers[k.toLowerCase()] = v;

  const result = await app.handle({
    method: (req.method ?? "GET").toUpperCase(),
    path: url.pathname,
    headers,
    query: Object.fromEntries(url.searchParams),
    rawBody: chunks.length ? Buffer.concat(chunks).toString("utf8") : null,
    requestId: randomUUID(),
  });
  res.writeHead(result.status, result.headers);
  res.end(result.body === undefined ? "" : JSON.stringify(result.body));
}).listen(port, () => {
  console.log(`NutFeat API (dev) http://localhost:${port}`);
});
