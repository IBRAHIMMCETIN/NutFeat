import { IsoDateSchema, calculateClinicAverageAdherence, isoDateInTimeZone, keys } from "@nutfeat/shared";
import { z } from "zod";
import { requireTenantScope } from "../../shared/auth/guards.js";
import { parseWith } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, nowOf } from "../../shared/http/types.js";
import { ClientsRepository } from "../clients/clients.repository.js";
import { avatarUrlOf } from "../profile/avatar.js";

const OverviewQuerySchema = z.object({ date: IsoDateSchema.optional() });

/** Danışan listesinde dashboard için taranacak azami sayfa (100'erli). */
const MAX_CLIENT_PAGES = 10;

/**
 * `GET /api/dashboard/overview?date=YYYY-MM-DD` — klinik KPI'ları:
 * Aktif Danışan, Bekleyen Öğün (GSI1 inceleme kuyruğu sayacı) ve Günlük Uyum % (SUMMARY ortalaması),
 * ayrıca danışan bazlı günlük uyum listesi. Tam tarama yapılmaz.
 */
export const dashboardRoutes: Route[] = [
  protectedRoute("GET", "/api/dashboard/overview", ["DIETITIAN"], async ({ req, auth, deps }) => {
    const tenantId = requireTenantScope(auth);
    const { date: requestedDate } = parseWith(OverviewQuerySchema, req.query);
    const date = requestedDate ?? isoDateInTimeZone(nowOf(deps));
    const repo = new ClientsRepository(deps.db);

    const [clients, summaries, pending] = await Promise.all([
      (async () => {
        const all = [];
        let cursor: string | undefined;
        for (let i = 0; i < MAX_CLIENT_PAGES; i++) {
          const page = await repo.listByTenant(tenantId, 100, cursor);
          all.push(...page.items);
          if (!page.nextCursor) break;
          cursor = page.nextCursor;
        }
        return all;
      })(),
      repo.daySummaries(tenantId, date),
      deps.db.count({ index: "GSI1", partition: keys.gsi1.mealReview(tenantId, "PENDING_REVIEW") }),
    ]);

    const active = clients.filter((c) => c.status !== "DISABLED");
    const rows = (
      await Promise.all(
        active.map(async (c) => ({
          clientId: c.clientId,
          fullName: c.fullName,
          status: c.status,
          avatarUrl: await avatarUrlOf(deps, c.avatarKey),
          day: summaries.get(c.clientId) ?? null,
        })),
      )
    ).sort((a, b) => (b.day?.adherencePct ?? -1) - (a.day?.adherencePct ?? -1));

    return json(200, {
      date,
      activeClientsCount: active.length,
      pendingMealsCount: pending.count,
      pendingMealsCapped: pending.capped,
      avgDailyAdherencePct: calculateClinicAverageAdherence(
        active.map((c) => summaries.get(c.clientId)?.adherencePct ?? null),
      ),
      clients: rows,
    });
  }),
];
