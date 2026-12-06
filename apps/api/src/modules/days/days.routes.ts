import { DailySummaryMetricsSchema, averageLoggedSteps, isoDateInTimeZone, keys } from "@nutfeat/shared";
import { z } from "zod";
import { resolveClientScope } from "../../shared/auth/guards.js";
import { createClientDirectory } from "../../shared/db/client-directory.js";
import { parseWith } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, nowOf } from "../../shared/http/types.js";

const SummariesQuerySchema = z.object({ days: z.coerce.number().int().min(1).max(31).default(7) });
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * `GET /api/clients/:clientId/summaries?days=7` — son N günün SUMMARY kayıtları (BatchGet, tarama yok):
 * diyetisyen profilindeki 7 günlük su/uyku/adım/uyum özeti (+ `avgSteps`) ve danışanın haftalık görünümü.
 * Kayıt olmayan günler sıfır değerle değil, `null` metriklerle döner (eskiden yeniye).
 */
export const daysRoutes: Route[] = [
  protectedRoute(
    "GET",
    "/api/clients/:clientId/summaries",
    ["DIETITIAN", "CLIENT"],
    async ({ req, params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const { days } = parseWith(SummariesQuerySchema, req.query);
      const now = nowOf(deps).getTime();
      const dates = Array.from({ length: days }, (_, i) =>
        isoDateInTimeZone(new Date(now - (days - 1 - i) * DAY_MS)),
      );
      const items = await deps.db.batchGet(
        dates.map((d) => ({ PK: keys.clientDay(scope.clientId, d), SK: keys.summarySk() })),
      );
      const byDate = new Map(items.map((i) => [String(i.date), i]));
      const rows = dates.map((date) => {
        const parsed = DailySummaryMetricsSchema.safeParse(byDate.get(date));
        if (!parsed.success) {
          return {
            date,
            adherencePct: null,
            consumedKcal: 0,
            targetKcal: 0,
            loggedMealsCount: 0,
            plannedMealsCount: 0,
            waterConsumedMl: 0,
            waterTargetMl: 0,
            waterCompletionPct: null,
            sleepDurationHours: null,
            sleepQuality: null,
            steps: 0,
            targetSteps: 0,
            supplementsTakenCount: 0,
            supplementsPlannedCount: 0,
          };
        }
        const s = parsed.data;
        return {
          date,
          adherencePct: s.adherencePct,
          consumedKcal: s.consumedKcal,
          targetKcal: s.targetKcal,
          loggedMealsCount: s.loggedMealsCount,
          plannedMealsCount: s.plannedMealsCount,
          waterConsumedMl: s.waterConsumedMl,
          waterTargetMl: s.waterTargetMl,
          waterCompletionPct: s.waterCompletionPct,
          sleepDurationHours: s.sleepDurationHours,
          sleepQuality: s.sleepQuality,
          steps: s.steps,
          targetSteps: s.targetSteps,
          supplementsTakenCount: s.supplementsTakenCount,
          supplementsPlannedCount: s.supplementsPlannedCount,
        };
      });
      return json(200, { items: rows, avgSteps: averageLoggedSteps(rows.map((r) => r.steps)) });
    },
  ),
];
