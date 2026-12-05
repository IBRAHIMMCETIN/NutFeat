import { json } from "../../shared/http/types.js";
import { publicRoute, type Route } from "../../shared/http/router.js";

export const SERVICE_NAME = "nutfeat-api";
export const API_VERSION = "0.1.0";

/** `GET /api/health` — kimlik doğrulama gerektirmez; dış servislere çağrı yapmaz (ucuz ve hızlı). */
export const healthRoutes: Route[] = [
  publicRoute("GET", "/api/health", async ({ deps }) =>
    json(200, {
      status: "ok",
      service: SERVICE_NAME,
      version: API_VERSION,
      stage: deps.config.stage,
      region: deps.config.region,
      time: (deps.now?.() ?? new Date()).toISOString(),
    }),
  ),
];
