import {
  CreateFoodInputSchema,
  FoodSearchQuerySchema,
  IdSchema,
  normalizeFoodName,
  searchFoodsByName,
  type Food,
} from "@nutfeat/shared";
import { z } from "zod";
import { requireTenantScope } from "../../shared/auth/guards.js";
import { badRequest } from "../../shared/errors.js";
import { parseWith, readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, newIdOf, nowOf } from "../../shared/http/types.js";
import { FoodsRepository, foodFromInput, isActiveFood, scopeKeyOf } from "./foods.repository.js";

const MIN_QUERY_LENGTH = 2;

const FoodIdsQuerySchema = z.object({
  ids: z
    .string()
    .max(4000)
    .transform((v) => [
      ...new Set(
        v
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    ])
    .pipe(z.array(IdSchema).min(1).max(60)),
});

/**
 * `GET /api/foods?q=` — global katalog + kullanıcının kendi kiracısına ait besinler.
 * Kiracı her zaman JWT'den gelir; başka kiracının özel besinleri asla dönmez.
 */
export const foodsRoutes: Route[] = [
  protectedRoute(
    "GET",
    "/api/foods",
    ["DIETITIAN", "CLIENT", "PLATFORM_ADMIN"],
    async ({ req, auth, deps }) => {
      const query = parseWith(FoodSearchQuerySchema, req.query);
      const repo = new FoodsRepository(deps.db);
      const tenantId = auth.role === "PLATFORM_ADMIN" ? undefined : auth.tenantId;

      if (query.q !== undefined && query.q !== "") {
        const normalized = normalizeFoodName(query.q);
        if (normalized.replace(/ /g, "").length < MIN_QUERY_LENGTH)
          throw badRequest(`Arama en az ${MIN_QUERY_LENGTH} karakter olmalı`);

        // Kelime bazlı, Türkçe karakter duyarsız arama: kiracı besinleri önce, ardından global katalog.
        const [global, tenant] = await Promise.all([
          repo.globalCatalog(),
          tenantId ? repo.listAll(scopeKeyOf(tenantId), 5) : Promise.resolve([] as Food[]),
        ]);
        const items = [
          ...searchFoodsByName(tenant.filter(isActiveFood), query.q, query.limit),
          ...searchFoodsByName(global.filter(isActiveFood), query.q, query.limit),
        ].slice(0, query.limit);
        return json(200, { items, nextCursor: null });
      }

      // Arama yoksa: kapsam bazlı, sayfalı katalog listesi.
      const scope = query.scope ?? "GLOBAL";
      if (scope === "TENANT" && !tenantId) throw badRequest("Kiracı kapsamı bu kullanıcı için geçerli değil");
      const page = await repo.list(
        scopeKeyOf(scope === "TENANT" ? tenantId : undefined),
        query.limit,
        query.cursor,
      );
      return json(200, page);
    },
  ),

  /**
   * `GET /api/foods/by-ids?ids=a,b` — plan düzenleme için besinleri kimlikle getirir (en fazla 60).
   * Yalnızca global katalog + kullanıcının kendi kiracısının besinleri döner.
   */
  protectedRoute("GET", "/api/foods/by-ids", ["DIETITIAN", "CLIENT"], async ({ req, auth, deps }) => {
    const { ids } = parseWith(FoodIdsQuerySchema, req.query);
    const tenantId = auth.role === "PLATFORM_ADMIN" ? undefined : auth.tenantId;
    const foods = await new FoodsRepository(deps.db).resolveMany(tenantId, ids);
    return json(200, { items: [...foods.values()], nextCursor: null });
  }),

  /** `POST /api/foods` — diyetisyenin kendi kiracısına özel besin eklemesi. */
  protectedRoute("POST", "/api/foods", ["DIETITIAN"], async ({ req, auth, deps }) => {
    const tenantId = requireTenantScope(auth);
    const input = readJsonBody(req, CreateFoodInputSchema);
    const food = foodFromInput(input, newIdOf(deps));
    await new FoodsRepository(deps.db).create(food, scopeKeyOf(tenantId), nowOf(deps).toISOString());
    return json(201, food);
  }),
];
