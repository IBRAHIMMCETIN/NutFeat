import {
  AdminCreateFoodInputSchema,
  AdminUpdateFoodInputSchema,
  COOK_REQUIRED_CATEGORIES,
  CreateDietitianInputSchema,
  REVIEW_STATUSES,
  UpdateDietitianInputSchema,
  buildFoodDisplayLabel,
  isoDateInTimeZone,
  keys,
  normalizeFoodName,
  searchFoodsByName,
  type DietitianSummary,
  type Food,
} from "@nutfeat/shared";
import { z } from "zod";
import type { Db, Item } from "../../shared/db/dynamo.js";
import { AppError, notFound } from "../../shared/errors.js";
import { parseWith, readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, newIdOf, nowOf, type AppDeps } from "../../shared/http/types.js";
import { ClientsRepository } from "../clients/clients.repository.js";
import {
  FoodsRepository,
  invalidateGlobalCatalog,
  scopeKeyOf,
  toFoodItem,
} from "../foods/foods.repository.js";

const ADMIN = ["PLATFORM_ADMIN"] as const;
/** Kiracı listesinde okunacak azami sayfa (GSI1 `ALL_TENANTS`, 100'erli). */
const MAX_TENANT_PAGES = 10;
const MAX_CLIENT_PAGES = 10;

const str = (v: unknown): string | null => (typeof v === "string" && v !== "" ? v : null);

/** Erişim deseni: `GSI1PK = ALL_TENANTS` — tüm kiracı (diyetisyen/klinik) profilleri, tarama yok. */
async function listTenants(db: Db): Promise<Item[]> {
  const out: Item[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < MAX_TENANT_PAGES; i++) {
    const page: { items: Item[]; nextCursor: string | null } = await db.query({
      index: "GSI1",
      partition: keys.gsi1.allTenants(),
      limit: 100,
      cursor,
    });
    out.push(...page.items.filter((t) => t.entity === "TENANT" || String(t.SK) === "PROFILE"));
    cursor = page.nextCursor;
    if (!cursor) break;
  }
  return out;
}

async function tenantClients(db: Db, tenantId: string) {
  const repo = new ClientsRepository(db);
  const all = [];
  let cursor: string | undefined;
  for (let i = 0; i < MAX_CLIENT_PAGES; i++) {
    const page = await repo.listByTenant(tenantId, 100, cursor);
    all.push(...page.items);
    if (!page.nextCursor) break;
    cursor = page.nextCursor;
  }
  return all;
}

function toSummary(t: Item, clientsCount: number): DietitianSummary {
  return {
    tenantId: String(t.tenantId),
    name: str(t.name) ?? "",
    email: str(t.email) ?? "",
    clinicName: str(t.clinicName),
    title: str(t.title),
    status: str(t.status) ?? "ACTIVE",
    clientQuota: typeof t.clientQuota === "number" ? t.clientQuota : null,
    clientsCount,
    createdAt: str(t.createdAt),
  };
}

/** Türkiye günü (UTC+3) başlangıç/bitişi ISO olarak — GSI1SK (createdAt) aralık sorgusu için. */
function istanbulDayRange(date: string): [string, string] {
  const start = new Date(`${date}T00:00:00+03:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
  return [start.toISOString(), end.toISOString()];
}

const FoodsQuerySchema = z.object({
  q: z.string().trim().max(60).optional(),
  cursor: z.string().max(1024).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

async function updateTenant(deps: AppDeps, tenantId: string, fields: Record<string, unknown>): Promise<Item> {
  const names: Record<string, string> = {};
  const values: Record<string, unknown> = { ":now": nowOf(deps).toISOString() };
  const sets = ["updatedAt = :now"];
  Object.entries(fields).forEach(([k, v], i) => {
    names[`#f${i}`] = k;
    values[`:f${i}`] = v;
    sets.push(`#f${i} = :f${i}`);
  });
  const attrs = await deps.db.update({
    Key: keys.tenantProfile(tenantId),
    UpdateExpression: `SET ${sets.join(", ")}`,
    ConditionExpression: "attribute_exists(PK)",
    ExpressionAttributeNames: names,
    ExpressionAttributeValues: values,
    ReturnValues: "ALL_NEW",
  });
  return attrs ?? {};
}

/**
 * Super Admin (Cognito `SUPER_ADMIN` grubu → PLATFORM_ADMIN) uçları. KVKK gereği danışan sağlık verisine
 * (öğün, ölçüm, tahlil içerikleri) erişmez; yalnızca hesap, katalog ve toplam sayılar görülür.
 */
export const adminRoutes: Route[] = [
  /** `GET /api/admin/overview` — toplam diyetisyen, aktif danışan, bugünkü öğün/tahlil sayısı. */
  protectedRoute("GET", "/api/admin/overview", ADMIN, async ({ deps }) => {
    const date = isoDateInTimeZone(nowOf(deps));
    const [from, to] = istanbulDayRange(date);
    const tenants = await listTenants(deps.db);
    const perTenant = await Promise.all(
      tenants.map(async (t) => {
        const tenantId = String(t.tenantId);
        const repo = new ClientsRepository(deps.db);
        const [clients, summaries, labsToday, pendingLabs] = await Promise.all([
          tenantClients(deps.db, tenantId),
          repo.daySummaries(tenantId, date),
          Promise.all(
            REVIEW_STATUSES.map((s) =>
              deps.db.count({
                index: "GSI1",
                partition: keys.gsi1.labReview(tenantId, s),
                sortKey: { between: [from, `${to}~`] },
              }),
            ),
          ),
          deps.db.count({ index: "GSI1", partition: keys.gsi1.labReview(tenantId, "PENDING_REVIEW") }),
        ]);
        return {
          activeClients: clients.filter((c) => c.status === "ACTIVE").length,
          meals: [...summaries.values()].reduce((s, d) => s + d.loggedMealsCount, 0),
          labs: labsToday.reduce((s, c) => s + c.count, 0),
          pendingLabs: pendingLabs.count,
        };
      }),
    );
    const catalog = await new FoodsRepository(deps.db).globalCatalog();
    return json(200, {
      date,
      dietitiansCount: tenants.length,
      activeDietitiansCount: tenants.filter((t) => t.status !== "DISABLED").length,
      activeClientsCount: perTenant.reduce((s, t) => s + t.activeClients, 0),
      mealsToday: perTenant.reduce((s, t) => s + t.meals, 0),
      labsToday: perTenant.reduce((s, t) => s + t.labs, 0),
      pendingLabs: perTenant.reduce((s, t) => s + t.pendingLabs, 0),
      catalogFoodsCount: catalog.filter((f) => f.active !== false).length,
    });
  }),

  /** `GET /api/admin/dietitians` — diyetisyen/klinik listesi, danışan sayısı ve kota. */
  protectedRoute("GET", "/api/admin/dietitians", ADMIN, async ({ deps }) => {
    const tenants = await listTenants(deps.db);
    const items = await Promise.all(
      tenants.map(async (t) => {
        const { count } = await deps.db.count({
          partition: keys.tenantProfile(String(t.tenantId)).PK,
          sortKey: { beginsWith: "CLIENT#" },
        });
        return toSummary(t, count);
      }),
    );
    items.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    return json(200, { items });
  }),

  /**
   * `POST /api/admin/dietitians` — Cognito'da DIETITIAN kullanıcısı (geçici şifreli davet e-postası)
   * + kiracı profili. Profil yazımı başarısız olursa Cognito kullanıcısı silinir (telafi).
   */
  protectedRoute("POST", "/api/admin/dietitians", ADMIN, async ({ req, deps, log }) => {
    const input = readJsonBody(req, CreateDietitianInputSchema);
    const tenantId = newIdOf(deps);
    const email = input.email.toLowerCase();
    const user = await deps.identity.createDietitianUser({ email, name: input.name, tenantId });
    const now = nowOf(deps).toISOString();
    const item: Item = {
      ...keys.tenantProfile(tenantId),
      GSI1PK: keys.gsi1.allTenants(),
      GSI1SK: `TENANT#${tenantId}`,
      entity: "TENANT",
      tenantId,
      name: input.name,
      email,
      clinicName: input.clinicName,
      ...(input.title ? { title: input.title } : {}),
      ...(input.clientQuota ? { clientQuota: input.clientQuota } : {}),
      status: "ACTIVE",
      cognitoSub: user.sub,
      cognitoUsername: user.username,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await deps.db.put(item, { ConditionExpression: "attribute_not_exists(PK)" });
    } catch (err) {
      log.error("tenant_profile_write_failed_rolling_back", { tenantId });
      await deps.identity.deleteUser(user.username).catch(() => log.error("tenant_cognito_rollback_failed"));
      throw err;
    }
    log.info("dietitian_created", { tenantId });
    return json(201, toSummary(item, 0));
  }),

  /** `PATCH /api/admin/dietitians/:tenantId` — aktif/pasif (Cognito girişi de kapanır) ve danışan kotası. */
  protectedRoute("PATCH", "/api/admin/dietitians/:tenantId", ADMIN, async ({ req, params, deps, log }) => {
    const tenantId = params.tenantId ?? "";
    const input = readJsonBody(req, UpdateDietitianInputSchema);
    const current = await deps.db.get(keys.tenantProfile(tenantId));
    if (!current || current.entity !== "TENANT") throw notFound("Diyetisyen bulunamadı");

    if (input.status && input.status !== current.status) {
      const username = str(current.cognitoUsername) ?? str(current.email);
      if (!username) throw new AppError(409, "NO_COGNITO_USER", "Bu diyetisyenin giriş hesabı bulunamadı");
      await deps.identity.setUserEnabled(username, input.status === "ACTIVE");
    }
    const fields: Record<string, unknown> = { ...input };
    // Kota kaldırma (sınırsız) DynamoDB'de 0 değil, null ile tutulur.
    if (input.clientQuota === null) fields.clientQuota = null;
    const updated = await updateTenant(deps, tenantId, fields);
    const { count } = await deps.db.count({
      partition: keys.tenantProfile(tenantId).PK,
      sortKey: { beginsWith: "CLIENT#" },
    });
    log.info("dietitian_updated", { tenantId, status: input.status ?? null });
    return json(200, toSummary(updated, count));
  }),

  /** `GET /api/admin/foods?q=` — global katalog (pasif kalemler dahil); arama yoksa sayfalı liste. */
  protectedRoute("GET", "/api/admin/foods", ADMIN, async ({ req, deps }) => {
    const query = parseWith(FoodsQuerySchema, req.query);
    const repo = new FoodsRepository(deps.db);
    if (query.q) {
      const all = await repo.listAll(scopeKeyOf(undefined));
      return json(200, { items: searchFoodsByName(all, query.q, query.limit), nextCursor: null });
    }
    return json(200, await repo.list(scopeKeyOf(undefined), query.limit, query.cursor));
  }),

  /** `POST /api/admin/foods` — global kataloğa yeni besin. */
  protectedRoute("POST", "/api/admin/foods", ADMIN, async ({ req, deps, log }) => {
    const input = readJsonBody(req, AdminCreateFoodInputSchema);
    const requiresCooking = input.requiresCooking ?? COOK_REQUIRED_CATEGORIES.has(input.category);
    const food: Food = {
      foodId: `adm-${newIdOf(deps)}`.slice(0, 64),
      scope: "GLOBAL",
      name: input.name,
      displayLabel: buildFoodDisplayLabel({
        name: input.name,
        weightState: input.weightState,
        requiresCooking,
      }),
      normalizedName: normalizeFoodName(input.name),
      category: input.category,
      weightState: input.weightState,
      requiresCooking,
      per100g: input.per100g,
      ...(input.defaultServingG !== undefined ? { defaultServingG: input.defaultServingG } : {}),
      source: "ADMIN",
      ...(input.unit ? { unit: input.unit } : {}),
      ...(input.measure ? { measure: input.measure } : {}),
      ...(input.portions ? { portions: input.portions } : {}),
      active: true,
    };
    await new FoodsRepository(deps.db).create(food, scopeKeyOf(undefined), nowOf(deps).toISOString());
    invalidateGlobalCatalog(deps.db);
    log.info("admin_food_created", { foodId: food.foodId });
    return json(201, food);
  }),

  /** `PATCH /api/admin/foods/:foodId` — makro/porsiyon/ad düzenleme veya pasife alma (`active: false`). */
  protectedRoute("PATCH", "/api/admin/foods/:foodId", ADMIN, async ({ req, params, deps, log }) => {
    const input = readJsonBody(req, AdminUpdateFoodInputSchema);
    const repo = new FoodsRepository(deps.db);
    const scope = scopeKeyOf(undefined);
    const existing = await repo.get(scope, params.foodId ?? "");
    if (!existing) throw notFound("Besin bulunamadı");
    const prev = await deps.db.get(keys.food(scope, existing.foodId));

    const { defaultServingG, portions, ...rest } = input;
    const next: Food = { ...existing, ...rest };
    if (defaultServingG === null) delete next.defaultServingG;
    else if (defaultServingG !== undefined) next.defaultServingG = defaultServingG;
    if (portions === null) delete next.portions;
    else if (portions !== undefined) next.portions = portions;
    if (input.name || input.category) {
      next.normalizedName = normalizeFoodName(next.name);
      next.displayLabel = buildFoodDisplayLabel(next);
    }
    const now = nowOf(deps).toISOString();
    await deps.db.put({
      ...toFoodItem(next, scope, now),
      createdAt: typeof prev?.createdAt === "string" ? prev.createdAt : now,
      updatedBy: "PLATFORM_ADMIN",
    });
    invalidateGlobalCatalog(deps.db);
    log.info("admin_food_updated", { foodId: next.foodId, active: next.active ?? true });
    return json(200, next);
  }),
];
