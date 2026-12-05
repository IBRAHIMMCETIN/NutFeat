import type { Route } from "../shared/http/router.js";
import { clientsRoutes } from "./clients/clients.routes.js";
import { dashboardRoutes } from "./dashboard/dashboard.routes.js";
import { dietPlansRoutes } from "./diet-plans/diet-plans.routes.js";
import { foodsRoutes } from "./foods/foods.routes.js";
import { healthRoutes } from "./health/health.routes.js";
import { mealLogsRoutes } from "./meal-logs/meal-logs.routes.js";
import { meRoutes } from "./me/me.routes.js";

/**
 * Modüler monolit rota kaydı. Yeni modüller (meal-logs, wellness, tanita, progress-photos,
 * lab-results, supplements, media, notifications, audit) buraya eklenir.
 */
export const allRoutes: Route[] = [
  ...healthRoutes,
  ...meRoutes,
  ...dashboardRoutes,
  ...clientsRoutes,
  ...foodsRoutes,
  ...dietPlansRoutes,
  ...mealLogsRoutes,
];
