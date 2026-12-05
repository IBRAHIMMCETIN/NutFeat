import { allRoutes } from "./modules/index.js";
import { assertRole, authenticate } from "./shared/auth/authenticate.js";
import { AppError, toAppError } from "./shared/errors.js";
import { Router, type Route } from "./shared/http/router.js";
import type { AppDeps, HttpRequest, HttpResponse } from "./shared/http/types.js";

export interface App {
  handle(req: HttpRequest): Promise<HttpResponse>;
}

const BASE_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
};

function errorResponse(err: AppError, requestId: string): HttpResponse {
  return {
    status: err.status,
    body: {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
        requestId,
      },
    },
  };
}

/**
 * Uygulama çekirdeği: rota eşleme → JWT doğrulama → rol kontrolü → handler → merkezi hata yakalama.
 * Taşıma katmanından bağımsızdır; Lambda adaptörü `handlers/api.ts` içindedir.
 */
export function createApp(deps: AppDeps, routes: readonly Route[] = allRoutes): App {
  const router = new Router(routes);

  return {
    async handle(req) {
      const started = Date.now();
      const log = deps.logger.child({ requestId: req.requestId, method: req.method });
      let routePath: string | undefined;
      let response: HttpResponse;

      try {
        const match = router.match(req.method, req.path);
        if (match.kind === "not_found") throw new AppError(404, "ROUTE_NOT_FOUND", "Uç bulunamadı");
        if (match.kind === "method_not_allowed") {
          throw new AppError(405, "METHOD_NOT_ALLOWED", "Bu uç için HTTP metodu desteklenmiyor");
        }
        routePath = match.route.path;
        const base = { req, params: match.params, deps, log };

        if (match.route.access.kind === "public") {
          response = await match.route.handler({ ...base, auth: null });
        } else {
          const auth = await authenticate(req.headers, deps.verifier, log);
          assertRole(auth, match.route.access.roles);
          response = await match.route.handler({ ...base, auth });
        }
      } catch (err) {
        const appErr = toAppError(err);
        if (appErr.status >= 500) {
          log.error("request_failed", { code: appErr.code, error: appErr.cause ?? appErr });
        } else {
          log.warn("request_rejected", { code: appErr.code, status: appErr.status });
        }
        response = errorResponse(appErr, req.requestId);
      }

      log.info("request_completed", {
        route: routePath ?? null,
        status: response.status,
        durationMs: Date.now() - started,
      });

      return {
        ...response,
        headers: { ...BASE_HEADERS, "x-request-id": req.requestId, ...response.headers },
      };
    },
  };
}
