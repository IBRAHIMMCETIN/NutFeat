import { USER_ROLES } from "@nutfeat/shared";
import { json } from "../../shared/http/types.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";

/**
 * `GET /api/me` — JWT'den çözülen kimlik bağlamı.
 * T1.1'de profil (diyetisyen/danışan kaydı) ile zenginleştirilecek.
 */
export const meRoutes: Route[] = [
  protectedRoute("GET", "/api/me", USER_ROLES, async ({ auth }) =>
    json(200, {
      sub: auth.sub,
      role: auth.role,
      tenantId: auth.tenantId ?? null,
      clientId: auth.role === "CLIENT" ? auth.clientId : null,
    }),
  ),
];
