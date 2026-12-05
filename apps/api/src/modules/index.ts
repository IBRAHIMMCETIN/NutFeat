import type { Route } from "../shared/http/router.js";
import { healthRoutes } from "./health/health.routes.js";
import { meRoutes } from "./me/me.routes.js";

/**
 * Modüler monolit rota kaydı. Yeni modüller (clients, foods, diet-plans, meal-logs, wellness,
 * tanita, progress-photos, lab-results, supplements, media, notifications, audit) buraya eklenir.
 */
export const allRoutes: Route[] = [...healthRoutes, ...meRoutes];
