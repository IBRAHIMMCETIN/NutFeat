import type { Route } from "../shared/http/router.js";
import { clientsRoutes } from "./clients/clients.routes.js";
import { dashboardRoutes } from "./dashboard/dashboard.routes.js";
import { dietPlansRoutes } from "./diet-plans/diet-plans.routes.js";
import { foodsRoutes } from "./foods/foods.routes.js";
import { healthRoutes } from "./health/health.routes.js";
import { mealLogsRoutes } from "./meal-logs/meal-logs.routes.js";
import { meRoutes } from "./me/me.routes.js";
import { adminRoutes } from "./admin/admin.routes.js";
import { appointmentsRoutes } from "./appointments/appointments.routes.js";
import { daysRoutes } from "./days/days.routes.js";
import { labResultsRoutes } from "./lab-results/lab-results.routes.js";
import { messagesRoutes } from "./messages/messages.routes.js";
import { measurementsRoutes } from "./measurements/measurements.routes.js";
import { profileRoutes } from "./profile/profile.routes.js";
import { consentsRoutes } from "./consents/consents.routes.js";
import { clinicalNotesRoutes } from "./clinical-notes/clinical-notes.routes.js";
import { progressPhotosRoutes } from "./progress-photos/progress-photos.routes.js";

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
  ...daysRoutes,
  ...measurementsRoutes,
  ...labResultsRoutes,
  ...profileRoutes,
  ...consentsRoutes,
  ...progressPhotosRoutes,
  ...appointmentsRoutes,
  ...messagesRoutes,
  ...clinicalNotesRoutes,
  ...adminRoutes,
];
