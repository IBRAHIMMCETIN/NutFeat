import { CreateDietPlanInputSchema, keys } from "@nutfeat/shared";
import { resolveClientScope } from "../../shared/auth/guards.js";
import { createClientDirectory } from "../../shared/db/client-directory.js";
import { AppError, toAppError } from "../../shared/errors.js";
import { readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, newIdOf, nowOf } from "../../shared/http/types.js";
import { assertFoodsResolved, enrichPlannedMeals } from "../foods/food-macros.js";
import { FoodsRepository } from "../foods/foods.repository.js";
import { notifyClient } from "../notifications/notifications.service.js";
import { DietPlansRepository, newDietPlan } from "./diet-plans.repository.js";

export const dietPlansRoutes: Route[] = [
  /**
   * `POST /api/clients/:clientId/diet-plans` — yeni diyet listesini yayınlar; önceki ACTIVE plan aynı
   * transaction içinde ARCHIVED olur. Öğünler `scheduledTime` ve `targetKcal` içerir.
   */
  protectedRoute(
    "POST",
    "/api/clients/:clientId/diet-plans",
    ["DIETITIAN"],
    async ({ req, params, auth, deps, log }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const input = readJsonBody(req, CreateDietPlanInputSchema);
      const foodIds = input.meals.flatMap((m) =>
        m.items.map((i) => i.foodId).filter((id): id is string => !!id),
      );
      const foods = await new FoodsRepository(deps.db).resolveMany(scope.tenantId, foodIds);
      assertFoodsResolved(foodIds, foods);
      const now = nowOf(deps).toISOString();
      const plan = newDietPlan(
        { ...input, meals: enrichPlannedMeals(input.meals, foods) },
        { ...scope, planId: newIdOf(deps) },
        now,
      );

      try {
        // Danışan profilindeki "Günlük Hedefler" günün hedeflerinde önceliklidir; yeni planın hedefleri
        // aynı transaction içinde profile de yazılır ki plan ile profil ayrışmasın (planda olmayan
        // uyku/adım gibi alanlar profildeki değerleriyle korunur).
        const profileKey = keys.clientProfile(scope.tenantId, scope.clientId);
        const existing = (await deps.db.get(profileKey))?.targets;
        const profileTargetsOp = {
          Update: {
            Key: profileKey,
            UpdateExpression: "SET #targets = :targets, #updatedAt = :now",
            ConditionExpression: "attribute_exists(PK)",
            ExpressionAttributeNames: { "#targets": "targets", "#updatedAt": "updatedAt" },
            ExpressionAttributeValues: {
              ":targets": {
                ...(existing && typeof existing === "object" ? existing : {}),
                ...plan.dailyTargets,
              },
              ":now": now,
            },
          },
        };
        const { archivedPlanId } = await new DietPlansRepository(deps.db).publish(plan, auth.sub, now, [
          profileTargetsOp,
        ]);
        log.info("diet_plan_published", { clientId: scope.clientId, planId: plan.planId, archivedPlanId });
        await notifyClient(deps, log, {
          ...scope,
          type: "PLAN_PUBLISHED",
          title: archivedPlanId ? "Diyet planınız güncellendi" : "Yeni diyet planınız hazır",
          body: `${plan.title} · ${plan.dailyTargets.kcal} kcal / gün`,
          link: "/meals",
        });
        return json(201, { plan, archivedPlanId });
      } catch (err) {
        const appErr = toAppError(err);
        if (appErr.status === 409) {
          throw new AppError(
            409,
            "PLAN_CONFLICT",
            "Plan eşzamanlı olarak güncellendi, lütfen tekrar deneyin",
            {
              cause: err,
            },
          );
        }
        throw err;
      }
    },
  ),

  /** `GET /api/clients/:clientId/diet-plans/active` — diyetisyen (kendi kiracısı) veya danışanın kendisi. */
  protectedRoute(
    "GET",
    "/api/clients/:clientId/diet-plans/active",
    ["DIETITIAN", "CLIENT"],
    async ({ params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const plan = await new DietPlansRepository(deps.db).getActive(scope.clientId);
      // Derinlemesine savunma: plan kaydı JWT kiracısına ait değilse hiç yokmuş gibi davran.
      if (!plan || plan.tenantId !== scope.tenantId) {
        throw new AppError(404, "NO_ACTIVE_PLAN", "Aktif diyet planı bulunamadı");
      }
      return json(200, plan);
    },
  ),
];
