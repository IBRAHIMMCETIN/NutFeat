import { randomUUID } from "node:crypto";
import type { AuthContext } from "@nutfeat/shared";
import type { IdentityProvider } from "../auth/identity.js";
import type { AppConfig } from "../config.js";
import type { Db } from "../db/dynamo.js";
import type { Logger } from "../logger.js";
import type { MediaStorage } from "../s3/media.js";
import type { TokenVerifier } from "../auth/jwt.js";
import type { PushSender } from "../push/expo.js";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS" | "HEAD";

/** Taşıma katmanından (API Gateway) bağımsız iç istek modeli. */
export interface HttpRequest {
  /** Büyük harfli HTTP metodu; tanınmayan metotlar router'da 404/405 ile sonuçlanır. */
  method: string;
  path: string;
  headers: Record<string, string>;
  query: Record<string, string>;
  /** Ham gövde (UTF-8). JSON ayrıştırma `readJsonBody` ile yapılır. */
  rawBody: string | null;
  requestId: string;
}

export interface HttpResponse {
  status: number;
  headers?: Record<string, string>;
  body?: unknown;
}

/** Uygulamanın dış bağımlılıkları; testlerde sahteleri enjekte edilir. */
export interface AppDeps {
  config: AppConfig;
  logger: Logger;
  verifier: TokenVerifier;
  db: Db;
  media: MediaStorage;
  identity: IdentityProvider;
  /** Expo push gönderici (yoksa yalnızca uygulama içi bildirim yazılır). */
  push?: PushSender;
  now?: () => Date;
  /** Yeni kayıt kimlikleri (varsayılan: crypto.randomUUID). */
  newId?: () => string;
}

export const nowOf = (deps: AppDeps): Date => deps.now?.() ?? new Date();
export const newIdOf = (deps: AppDeps): string => deps.newId?.() ?? randomUUID();

export interface BaseRouteContext {
  req: HttpRequest;
  params: Record<string, string>;
  deps: AppDeps;
  log: Logger;
}

export interface PublicRouteContext extends BaseRouteContext {
  auth: null;
}

export interface AuthedRouteContext extends BaseRouteContext {
  auth: AuthContext;
}

export const json = (status: number, body: unknown, headers?: Record<string, string>): HttpResponse => ({
  status,
  body,
  ...(headers ? { headers } : {}),
});
