import {
  CreateClientInputSchema,
  ListClientsQuerySchema,
  UpdateClientProfileInputSchema,
  UpdateClientTargetsInputSchema,
  SK_PREFIX,
  calculateClinicalNutritionTargets,
  selectClinicalMeasurement,
  isoDateInTimeZone,
  keys,
} from "@nutfeat/shared";
import { requireTenantScope, resolveClientScope } from "../../shared/auth/guards.js";
import { createClientDirectory } from "../../shared/db/client-directory.js";
import { AppError, notFound } from "../../shared/errors.js";
import { parseWith, readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, newIdOf, nowOf, type AppDeps } from "../../shared/http/types.js";
import { listMeasurements } from "../measurements/measurements.routes.js";
import { avatarUrlOf } from "../profile/avatar.js";
import { DayRepository } from "../days/day.repository.js";
import { DietPlansRepository } from "../diet-plans/diet-plans.repository.js";
import {
  ClientsRepository,
  newClientProfile,
  profileTargetPatch,
  touchesDietary,
} from "./clients.repository.js";

/** `date` dahil geriye doğru `n` günün ISO tarihleri (UTC takvim aritmetiği). */
function lastDates(date: string, n: number): string[] {
  const base = Date.parse(`${date}T00:00:00.000Z`);
  return Array.from({ length: n }, (_, i) => new Date(base - i * 86_400_000).toISOString().slice(0, 10));
}

/**
 * Super Admin'in tanımladığı danışan kotası (`clientQuota`) doluysa yeni danışan eklenemez.
 * Kota tanımlı değilse sınırsızdır. Pasif (DISABLED) kiracı danışan ekleyemez.
 */
async function assertClientQuota(deps: AppDeps, tenantId: string): Promise<void> {
  const tenant = await deps.db.get(keys.tenantProfile(tenantId));
  if (tenant?.status === "DISABLED") throw new AppError(403, "TENANT_DISABLED", "Hesabınız pasif durumda");
  const quota = typeof tenant?.clientQuota === "number" ? tenant.clientQuota : null;
  if (quota === null) return;
  const { count } = await deps.db.count({
    partition: keys.tenantProfile(tenantId).PK,
    sortKey: { beginsWith: SK_PREFIX.client },
  });
  if (count >= quota) {
    throw new AppError(
      409,
      "CLIENT_QUOTA_EXCEEDED",
      `Danışan kotanız dolu (${quota}). Kota artışı için yöneticinize başvurun.`,
    );
  }
}

export const clientsRoutes: Route[] = [
  /**
   * `POST /api/clients` — Cognito'da CLIENT kullanıcısı (custom:tenantId/custom:clientId) + DynamoDB profili.
   * DynamoDB yazımı başarısız olursa Cognito kullanıcısı silinerek telafi edilir.
   */
  protectedRoute("POST", "/api/clients", ["DIETITIAN"], async ({ req, auth, deps, log }) => {
    const tenantId = requireTenantScope(auth);
    const input = readJsonBody(req, CreateClientInputSchema);
    await assertClientQuota(deps, tenantId);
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
    const insights =
      query.include === "insights"
        ? await repo.insights(
            page.items.map((c) => c.clientId),
            lastDates(date, 7),
          )
        : null;
    return json(200, {
      date,
      items: await Promise.all(
        page.items.map(async (client) => ({
          ...client,
          avatarUrl: await avatarUrlOf(deps, client.avatarKey),
          day: summaries.get(client.clientId) ?? null,
          ...(insights
            ? { insights: insights.get(client.clientId) ?? { latestWeightKg: null, lastActivityAt: null } }
            : {}),
        })),
      ),
      nextCursor: page.nextCursor,
    });
  }),

  /** `GET /api/clients/:clientId` — diyetisyen kendi kiracısındaki danışanı, danışan yalnızca kendini okur. */
  protectedRoute("GET", "/api/clients/:clientId", ["DIETITIAN", "CLIENT"], async ({ params, auth, deps }) => {
    const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
    const profile = await new ClientsRepository(deps.db).get(scope.tenantId, scope.clientId);
    if (!profile) throw notFound("Danışan bulunamadı");
    return json(200, { ...profile, avatarUrl: await avatarUrlOf(deps, profile.avatarKey) });
  }),

  /**
   * `PATCH /api/clients/:clientId/profile` — cinsiyet, doğum tarihi, boy, aktivite düzeyi, beslenme hedefi
   * telefon, beslenme tercihleri, alerjenler, tüketilmeyen besinler ve beslenme notu. Danışan yalnızca kendi profilini, diyetisyen kendi kiracısındaki danışanı günceller.
   */
  protectedRoute(
    "PATCH",
    "/api/clients/:clientId/profile",
    ["DIETITIAN", "CLIENT"],
    async ({ req, params, auth, deps, log }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const input = readJsonBody(req, UpdateClientProfileInputSchema);
      const now = nowOf(deps);
      const profile = await new ClientsRepository(deps.db).updateProfile(
        scope.tenantId,
        scope.clientId,
        input,
        now.toISOString(),
        // Danışan beslenme tercihlerini kendisi kaydettiğinde ilk kurulum adımı tamamlanmış sayılır.
        { markDietaryCompleted: auth.role === "CLIENT" && touchesDietary(input) },
      );
      // Su/adım hedefi değiştiyse aktif plan ve bugünün özeti aynı hedefe çekilir (iki ekran senkron).
      const targetPatch = profileTargetPatch(input);
      if (Object.keys(targetPatch).length) {
        await new DietPlansRepository(deps.db).syncDailyTargets(
          scope.tenantId,
          scope.clientId,
          targetPatch,
          now.toISOString(),
        );
        await new DayRepository(deps.db).refreshSummaryTargets(
          scope.tenantId,
          scope.clientId,
          isoDateInTimeZone(now),
          now.toISOString(),
        );
      }
      log.info("client_profile_updated", {
        clientId: scope.clientId,
        by: auth.role,
        fields: Object.keys(input),
      });
      return json(200, { ...profile, avatarUrl: await avatarUrlOf(deps, profile.avatarKey) });
    },
  ),

  /**
   * `GET /api/clients/:clientId/clinical-targets` — profil + güncel ölçümden (Tanita/ev) klinik ihtiyaç:
   * BMR (Katch-McArdle / Mifflin-St Jeor), TDEE, önerilen kalori ve P/K/Y gramları.
   */
  protectedRoute(
    "GET",
    "/api/clients/:clientId/clinical-targets",
    ["DIETITIAN", "CLIENT"],
    async ({ params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const [profile, measurements] = await Promise.all([
        new ClientsRepository(deps.db).get(scope.tenantId, scope.clientId),
        listMeasurements(deps.db, scope),
      ]);
      if (!profile) throw notFound("Danışan bulunamadı");
      const referenceDate = isoDateInTimeZone(nowOf(deps));
      const measurement = selectClinicalMeasurement(measurements);
      return json(200, {
        referenceDate,
        measurement,
        result: calculateClinicalNutritionTargets(profile, measurement, referenceDate),
      });
    },
  ),

  /** `PATCH /api/clients/:clientId/targets` — günlük kalori/makro/su/uyku hedefleri. */
  protectedRoute(
    "PATCH",
    "/api/clients/:clientId/targets",
    ["DIETITIAN"],
    async ({ req, params, auth, deps, log }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const targets = readJsonBody(req, UpdateClientTargetsInputSchema);
      const now = nowOf(deps);
      const profile = await new ClientsRepository(deps.db).updateTargets(
        scope.tenantId,
        scope.clientId,
        targets,
        now.toISOString(),
      );
      // Aktif plandaki hedefler de aynı değerlere çekilir; bugünün özeti güncel hedeflerle yeniden yazılır.
      const syncedPlanId = await new DietPlansRepository(deps.db).syncDailyTargets(
        scope.tenantId,
        scope.clientId,
        targets,
        now.toISOString(),
      );
      const summaryRefreshed = await new DayRepository(deps.db).refreshSummaryTargets(
        scope.tenantId,
        scope.clientId,
        isoDateInTimeZone(now),
        now.toISOString(),
      );
      log.info("client_targets_updated", { clientId: scope.clientId, syncedPlanId, summaryRefreshed });
      return json(200, profile);
    },
  ),
];
