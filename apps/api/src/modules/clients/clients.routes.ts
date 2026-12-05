import {
  CreateClientInputSchema,
  ListClientsQuerySchema,
  UpdateClientTargetsInputSchema,
  isoDateInTimeZone,
} from "@nutfeat/shared";
import { requireTenantScope, resolveClientScope } from "../../shared/auth/guards.js";
import { createClientDirectory } from "../../shared/db/client-directory.js";
import { notFound } from "../../shared/errors.js";
import { parseWith, readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, newIdOf, nowOf } from "../../shared/http/types.js";
import { ClientsRepository, newClientProfile } from "./clients.repository.js";

export const clientsRoutes: Route[] = [
  /**
   * `POST /api/clients` — Cognito'da CLIENT kullanıcısı (custom:tenantId/custom:clientId) + DynamoDB profili.
   * DynamoDB yazımı başarısız olursa Cognito kullanıcısı silinerek telafi edilir.
   */
  protectedRoute("POST", "/api/clients", ["DIETITIAN"], async ({ req, auth, deps, log }) => {
    const tenantId = requireTenantScope(auth);
    const input = readJsonBody(req, CreateClientInputSchema);
    const clientId = newIdOf(deps);
    const profile = newClientProfile(input, { tenantId, clientId }, nowOf(deps).toISOString());

    const user = await deps.identity.createClientUser({
      email: profile.email,
      fullName: profile.fullName,
      tenantId,
      clientId,
    });
    try {
      await new ClientsRepository(deps.db).create(profile, user.sub);
    } catch (err) {
      log.error("client_profile_write_failed_rolling_back", { clientId });
      await deps.identity.deleteUser(user.username).catch((rollbackErr: unknown) => {
        log.error("client_cognito_rollback_failed", { clientId, error: rollbackErr });
      });
      throw err;
    }
    log.info("client_created", { clientId });
    return json(201, profile);
  }),

  /** `GET /api/clients` — kiracının danışanları + seçili günün (varsayılan bugün) uyum/su/uyku özeti. */
  protectedRoute("GET", "/api/clients", ["DIETITIAN"], async ({ req, auth, deps }) => {
    const tenantId = requireTenantScope(auth);
    const query = parseWith(ListClientsQuerySchema, req.query);
    const date = query.date ?? isoDateInTimeZone(nowOf(deps));
    const repo = new ClientsRepository(deps.db);

    const [page, summaries] = await Promise.all([
      repo.listByTenant(tenantId, query.limit, query.cursor),
      repo.daySummaries(tenantId, date),
    ]);
    return json(200, {
      date,
      items: page.items.map((client) => ({ ...client, day: summaries.get(client.clientId) ?? null })),
      nextCursor: page.nextCursor,
    });
  }),

  /** `GET /api/clients/:clientId` — yalnızca kendi kiracısındaki danışan. */
  protectedRoute("GET", "/api/clients/:clientId", ["DIETITIAN"], async ({ params, auth, deps }) => {
    const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
    const profile = await new ClientsRepository(deps.db).get(scope.tenantId, scope.clientId);
    if (!profile) throw notFound("Danışan bulunamadı");
    return json(200, profile);
  }),

  /** `PATCH /api/clients/:clientId/targets` — günlük kalori/makro/su/uyku hedefleri. */
  protectedRoute(
    "PATCH",
    "/api/clients/:clientId/targets",
    ["DIETITIAN"],
    async ({ req, params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const targets = readJsonBody(req, UpdateClientTargetsInputSchema);
      const profile = await new ClientsRepository(deps.db).updateTargets(
        scope.tenantId,
        scope.clientId,
        targets,
        nowOf(deps).toISOString(),
      );
      return json(200, profile);
    },
  ),
];
