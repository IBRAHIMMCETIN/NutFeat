import {
  AddWaterInputSchema,
  IsoDateSchema,
  MEAL_TYPE_LABELS_TR,
  MealLogSchema,
  MealPhotoUploadInputSchema,
  ReviewMealActionInputSchema,
  UpsertMealLogInputSchema,
  UpsertSleepInputSchema,
  UpsertStepsInputSchema,
  isoDateInTimeZone,
  keys,
  type AuthContext,
  type MealLog,
} from "@nutfeat/shared";
import { z } from "zod";
import { requireTenantScope, resolveClientScope, type ClientScope } from "../../shared/auth/guards.js";
import { createClientDirectory } from "../../shared/db/client-directory.js";
import { AppError, forbidden, notFound, toAppError } from "../../shared/errors.js";
import { parseWith, readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, newIdOf, nowOf, type AppDeps } from "../../shared/http/types.js";
import { extensionForMime, mediaKeys } from "../../shared/s3/media.js";
import { DayRepository } from "../days/day.repository.js";
import { notifyClient } from "../notifications/notifications.service.js";
import { avatarUrlOf } from "../profile/avatar.js";
import { toMealItem, upsertMealLog, withPhotoUrl } from "./meal-logs.service.js";

/** CLIENT için kapsam her zaman JWT'deki kendi clientId'sidir. */
function ownClientScope(auth: AuthContext): ClientScope {
  if (auth.role !== "CLIENT") throw forbidden();
  return { tenantId: auth.tenantId, clientId: auth.clientId };
}

async function dayView(deps: AppDeps, scope: ClientScope, date: string) {
  const repo = new DayRepository(deps.db);
  const [day, targets] = await Promise.all([
    repo.load(scope.clientId, date),
    repo.targets(scope.tenantId, scope.clientId),
  ]);
  const computed = DayRepository.compute(day, targets);
  const summary = day.summary ?? computed;
  const { version: _version, ...metrics } = summary as typeof summary & { version?: number };
  return {
    date,
    // Adım alanları sonradan eklendiği için eski özetlerde hedef güncel hedeften tamamlanır.
    summary: {
      ...metrics,
      steps: computed.steps,
      targetSteps: computed.targetSteps,
      stepsCompletionPct: computed.stepsCompletionPct,
      // Uyku hedefi de sonradan eklendi; hedef her zaman güncel diyetisyen hedefinden gelir.
      targetSleepHours: computed.targetSleepHours,
      sleepCompletionPct: computed.sleepCompletionPct,
    },
    meals: await Promise.all(day.meals.map((m) => withPhotoUrl(deps, m))),
    water: day.waterLogs.map((w) => ({ amountMl: w.amountMl, loggedAt: w.loggedAt })),
    sleep: day.sleep,
    steps: day.steps,
  };
}

const HistoryQuerySchema = z.object({ days: z.coerce.number().int().min(1).max(31).default(14) });
const HistoryLimitSchema = z.object({ limit: z.coerce.number().int().min(1).max(50).default(30) });
const PendingQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().max(1024).optional(),
});

const dateParam = (raw: string | undefined) => parseWith(IsoDateSchema, raw);

export const mealLogsRoutes: Route[] = [
  /** `POST /api/meal-logs/upload-url` — yalnızca `tenants/<tId>/clients/<cId>/meals/...` anahtarı üretilir. */
  protectedRoute("POST", "/api/meal-logs/upload-url", ["CLIENT"], async ({ req, auth, deps }) => {
    const scope = ownClientScope(auth);
    const input = readJsonBody(req, MealPhotoUploadInputSchema);
    const mealId = newIdOf(deps);
    const key = mediaKeys.mealOriginal(
      scope.tenantId,
      scope.clientId,
      input.date,
      mealId,
      extensionForMime(input.mimeType),
    );
    const upload = await deps.media.presignUpload({
      key,
      kind: "MEAL_PHOTO",
      contentType: input.mimeType,
      contentLength: input.sizeBytes,
    });
    return json(200, {
      mealId,
      key,
      uploadUrl: upload.url,
      headers: upload.headers,
      expiresIn: upload.expiresIn,
    });
  }),

  /** `POST /api/meal-logs` — öğün kaydı oluştur/güncelle + atomik günlük özet. */
  protectedRoute("POST", "/api/meal-logs", ["CLIENT"], async ({ req, auth, deps, log }) => {
    const scope = ownClientScope(auth);
    const input = readJsonBody(req, UpsertMealLogInputSchema);
    const { meal, summary } = await upsertMealLog(deps, scope, input, {
      newId: () => newIdOf(deps),
      now: nowOf(deps).toISOString(),
    });
    log.info("meal_logged", { clientId: scope.clientId, mealId: meal.mealId, mealType: meal.mealType });
    return json(201, { meal: await withPhotoUrl(deps, meal), summary });
  }),

  /** `GET /api/clients/:clientId/days/:date` — günün özeti, öğünleri (fotoğraf URL'leriyle), su ve uyku. */
  protectedRoute(
    "GET",
    "/api/clients/:clientId/days/:date",
    ["DIETITIAN", "CLIENT"],
    async ({ params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      return json(200, await dayView(deps, scope, dateParam(params.date)));
    },
  ),

  /** `POST /api/clients/:clientId/days/:date/water` — tek dokunuşla su ekleme. */
  protectedRoute(
    "POST",
    "/api/clients/:clientId/days/:date/water",
    ["CLIENT"],
    async ({ req, params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const date = dateParam(params.date);
      const input = readJsonBody(req, AddWaterInputSchema);
      const now = nowOf(deps).toISOString();
      const repo = new DayRepository(deps.db);
      const [day, targets] = await Promise.all([
        repo.load(scope.clientId, date),
        repo.targets(scope.tenantId, scope.clientId),
      ]);
      const sk = keys.waterSk(now, newIdOf(deps));
      const waterLogs = [...day.waterLogs, { sk, amountMl: input.amountMl, loggedAt: now }];
      const metrics = DayRepository.compute({ ...day, waterLogs }, targets);
      await repo.writeWithSummary({
        ...scope,
        date,
        detailOps: [
          {
            Put: {
              Item: {
                PK: keys.clientDay(scope.clientId, date),
                SK: sk,
                entity: "WATER_LOG",
                amountMl: input.amountMl,
                loggedAt: now,
              },
            },
          },
        ],
        previous: day.summary,
        metrics,
        now,
      });
      return json(201, { summary: metrics });
    },
  ),

  /** `PUT /api/clients/:clientId/days/:date/sleep` — günlük uyku süresi ve kalitesi. */
  protectedRoute(
    "PUT",
    "/api/clients/:clientId/days/:date/sleep",
    ["CLIENT"],
    async ({ req, params, auth, deps, log }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const date = dateParam(params.date);
      const input = readJsonBody(req, UpsertSleepInputSchema);
      const now = nowOf(deps).toISOString();
      const repo = new DayRepository(deps.db);
      const [day, targets] = await Promise.all([
        repo.load(scope.clientId, date),
        repo.targets(scope.tenantId, scope.clientId),
      ]);
      // Kalite girilmediyse (±0,5 sa hızlı butonları / sağlık senkronu) mevcut kalite korunur.
      const sleep = {
        ...(day.sleep?.bedTime ? { bedTime: day.sleep.bedTime } : {}),
        ...(day.sleep?.wakeTime ? { wakeTime: day.sleep.wakeTime } : {}),
        ...input,
        quality: input.quality ?? day.sleep?.quality ?? null,
      };
      const metrics = DayRepository.compute({ ...day, sleep }, targets);
      await repo.writeWithSummary({
        ...scope,
        date,
        detailOps: [
          {
            Put: {
              Item: {
                PK: keys.clientDay(scope.clientId, date),
                SK: keys.sleepSk(),
                entity: "SLEEP_LOG",
                ...Object.fromEntries(Object.entries(sleep).filter(([, v]) => v !== null && v !== undefined)),
                updatedAt: now,
              },
            },
          },
        ],
        previous: day.summary,
        metrics,
        now,
      });
      log.info("sleep_logged", { clientId: scope.clientId, source: sleep.source });
      return json(200, { summary: metrics });
    },
  ),

  /**
   * `PUT /api/clients/:clientId/days/:date/steps` — günün toplam adım sayısı (manuel giriş veya
   * +1.000 / +2.500 hızlı artış). `STEPS` detay kaydı ve `SUMMARY` atomik yazılır.
   */
  protectedRoute(
    "PUT",
    "/api/clients/:clientId/days/:date/steps",
    ["CLIENT"],
    async ({ req, params, auth, deps, log }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const date = dateParam(params.date);
      const input = readJsonBody(req, UpsertStepsInputSchema);
      const now = nowOf(deps).toISOString();
      const repo = new DayRepository(deps.db);
      const [day, targets] = await Promise.all([
        repo.load(scope.clientId, date),
        repo.targets(scope.tenantId, scope.clientId),
      ]);
      const metrics = DayRepository.compute({ ...day, steps: input.steps }, targets);
      await repo.writeWithSummary({
        ...scope,
        date,
        detailOps: [
          {
            Put: {
              Item: {
                PK: keys.clientDay(scope.clientId, date),
                SK: keys.stepsSk(),
                entity: "STEPS_LOG",
                steps: input.steps,
                updatedAt: now,
              },
            },
          },
        ],
        previous: day.summary,
        metrics,
        now,
      });
      log.info("steps_logged", { clientId: scope.clientId });
      return json(200, { summary: metrics });
    },
  ),

  /** `GET /api/clients/:clientId/meal-logs?days=14` — galeri: son N günün öğünleri (fotoğraf + inceleme durumu). */
  protectedRoute(
    "GET",
    "/api/clients/:clientId/meal-logs",
    ["DIETITIAN", "CLIENT"],
    async ({ req, params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const { days } = parseWith(HistoryQuerySchema, req.query);
      const today = nowOf(deps);
      const dates = Array.from({ length: days }, (_, i) =>
        isoDateInTimeZone(new Date(today.getTime() - i * 24 * 60 * 60 * 1000)),
      );
      const repo = new DayRepository(deps.db);
      const loaded = await Promise.all(dates.map((d) => repo.load(scope.clientId, d)));
      const meals = loaded.flatMap((d) => d.meals).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return json(200, { items: await Promise.all(meals.map((m) => withPhotoUrl(deps, m))) });
    },
  ),

  /**
   * `GET /api/reviews/pending` — "Bugünkü Öğün İncelemeleri" kuyruğu (GSI1, en yeni önce),
   * danışan adı ve günlük özetle birlikte.
   */
  protectedRoute("GET", "/api/reviews/pending", ["DIETITIAN"], async ({ req, auth, deps }) => {
    const tenantId = requireTenantScope(auth);
    const query = parseWith(PendingQuerySchema, req.query);
    const page = await deps.db.query({
      index: "GSI1",
      partition: keys.gsi1.mealReview(tenantId, "PENDING_REVIEW"),
      limit: query.limit,
      cursor: query.cursor ?? null,
      scanForward: false,
    });
    const meals = page.items
      .map((i) => MealLogSchema.safeParse(i))
      .filter((r) => r.success)
      .map((r) => r.data)
      .filter((m) => m.tenantId === tenantId);

    const clientIds = [...new Set(meals.map((m) => m.clientId))];
    const [profiles, summaries] = await Promise.all([
      deps.db.batchGet(clientIds.map((c) => keys.clientProfile(tenantId, c))),
      deps.db.batchGet(meals.map((m) => ({ PK: keys.clientDay(m.clientId, m.date), SK: keys.summarySk() }))),
    ]);
    const names = new Map(profiles.map((p) => [String(p.clientId), String(p.fullName ?? "")]));
    const avatars = new Map(
      await Promise.all(
        profiles.map(async (p) => [String(p.clientId), await avatarUrlOf(deps, p.avatarKey)] as const),
      ),
    );
    const daySummary = new Map(summaries.map((s) => [`${String(s.clientId)}#${String(s.date)}`, s]));

    const items = await Promise.all(
      meals.map(async (m) => {
        const s = daySummary.get(`${m.clientId}#${m.date}`);
        return {
          ...(await withPhotoUrl(deps, m)),
          clientName: names.get(m.clientId) ?? "",
          clientAvatarUrl: avatars.get(m.clientId) ?? null,
          day: s
            ? {
                consumedKcal: s.consumedKcal,
                targetKcal: s.targetKcal,
                consumedProtein: s.consumedProtein,
                targetProtein: s.targetProtein,
                consumedCarbs: s.consumedCarbs,
                targetCarbs: s.targetCarbs,
                consumedFat: s.consumedFat,
                targetFat: s.targetFat,
                adherencePct: s.adherencePct ?? null,
              }
            : null,
        };
      }),
    );
    return json(200, { items, nextCursor: page.nextCursor });
  }),

  /**
   * `POST /api/meal-logs/:mealId/review` — Hızlı Onayla (yorumsuz), Yorumla ve Onayla veya
   * "Plana Uygun Değil" (NEEDS_REVISION). İncelenmiş öğünde tekrar çağrılırsa yorum/durum güncellenir.
   * Öğün zaten tüketildiği için hiçbir durum günlük kalori/makro özetini değiştirmez.
   */
  protectedRoute(
    "POST",
    "/api/meal-logs/:mealId/review",
    ["DIETITIAN"],
    async ({ req, params, auth, deps, log }) => {
      const input = readJsonBody(req, ReviewMealActionInputSchema);
      const scope = await resolveClientScope(auth, input.clientId, createClientDirectory(deps.db));
      const day = await new DayRepository(deps.db).load(scope.clientId, input.date);
      const meal = day.meals.find((m) => m.mealId === params.mealId);
      if (!meal || meal.tenantId !== scope.tenantId) throw notFound("Öğün kaydı bulunamadı");

      const now = nowOf(deps).toISOString();
      const reviewed: MealLog = {
        ...meal,
        reviewStatus: input.outcome === "NEEDS_REVISION" ? "NEEDS_REVISION" : "REVIEWED",
        dietitianComment: input.comment ?? null,
        reviewedAt: now,
        updatedAt: now,
      };
      try {
        // İyimser kilit: danışan öğünü bu arada güncellediyse yorum onun üzerine yazılmaz.
        await deps.db.put(
          { ...toMealItem(reviewed), reviewedBy: auth.sub },
          {
            ConditionExpression: "updatedAt = :seen",
            ExpressionAttributeValues: { ":seen": meal.updatedAt },
          },
        );
      } catch (err) {
        if (toAppError(err).status === 409) {
          throw new AppError(
            409,
            "MEAL_CHANGED",
            "Öğün bu sırada güncellendi, lütfen sayfayı yenileyip tekrar deneyin",
          );
        }
        throw err;
      }
      log.info("meal_reviewed", {
        clientId: scope.clientId,
        mealId: meal.mealId,
        status: reviewed.reviewStatus,
        withComment: !!input.comment,
        edit: meal.reviewStatus !== "PENDING_REVIEW",
      });
      await notifyClient(deps, log, {
        ...scope,
        type: "MEAL_REVIEWED",
        title:
          reviewed.reviewStatus === "NEEDS_REVISION"
            ? `${MEAL_TYPE_LABELS_TR[meal.mealType]} öğününüz için dikkat notu`
            : `${MEAL_TYPE_LABELS_TR[meal.mealType]} öğününüz onaylandı`,
        body: input.comment ?? "Diyetisyeniniz öğününüzü inceledi.",
        link: "/gallery",
      });
      return json(200, await withPhotoUrl(deps, reviewed));
    },
  ),

  /**
   * `GET /api/reviews/history?limit=30` — "İncelenenler": onaylanan ve "Plana Uygun Değil" işaretlenen
   * son öğünler (GSI1, iki durum bölümü birleştirilir, en yeni önce).
   */
  protectedRoute("GET", "/api/reviews/history", ["DIETITIAN"], async ({ req, auth, deps }) => {
    const tenantId = requireTenantScope(auth);
    const { limit } = parseWith(HistoryLimitSchema, req.query);
    const pages = await Promise.all(
      (["REVIEWED", "NEEDS_REVISION"] as const).map((status) =>
        deps.db.query({
          index: "GSI1",
          partition: keys.gsi1.mealReview(tenantId, status),
          limit,
          scanForward: false,
        }),
      ),
    );
    const meals = pages
      .flatMap((p) => p.items)
      .map((i) => MealLogSchema.safeParse(i))
      .filter((r) => r.success)
      .map((r) => r.data)
      .filter((m) => m.tenantId === tenantId)
      .sort((a, b) => (b.reviewedAt ?? b.updatedAt).localeCompare(a.reviewedAt ?? a.updatedAt))
      .slice(0, limit);
    const clientIds = [...new Set(meals.map((m) => m.clientId))];
    const profiles = await deps.db.batchGet(clientIds.map((c) => keys.clientProfile(tenantId, c)));
    const names = new Map(profiles.map((p) => [String(p.clientId), String(p.fullName ?? "")]));
    const items = await Promise.all(
      meals.map(async (m) => ({
        ...(await withPhotoUrl(deps, m)),
        clientName: names.get(m.clientId) ?? "",
        day: null,
      })),
    );
    return json(200, { items, nextCursor: null });
  }),
];
