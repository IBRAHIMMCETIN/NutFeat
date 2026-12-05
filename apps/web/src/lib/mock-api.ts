/**
 * `pnpm dev:mock` için bellek içi örnek API. Yalnızca arayüz geliştirme/demo içindir;
 * örnek besin kataloğu dinamik import ile ayrı parça olarak yalnızca VITE_USE_MOCK=true iken yüklenir.
 */
import {
  DEFAULT_NOTIFICATION_PREFS,
  normalizeFoodName,
  type ClientProfile,
  type DietPlan,
  type Food,
  type FoodSeedEntry,
} from "@nutfeat/shared";
import { ApiError, type ApiClient, type DaySnapshot } from "@nutfeat/shared/client";

export type ApiLike = Pick<
  ApiClient,
  | "me"
  | "kvkkConsent"
  | "dashboard"
  | "listClients"
  | "getClient"
  | "createClient"
  | "updateTargets"
  | "searchFoods"
  | "listFoods"
  | "createFood"
  | "publishDietPlan"
  | "activeDietPlan"
>;

const TODAY = new Date().toISOString().slice(0, 10);
const now = () => new Date().toISOString();

const targets = { kcal: 1850, protein: 110, carbs: 190, fat: 62, waterMl: 2500, sleepHours: 7.5 };

function client(clientId: string, fullName: string, extra: Partial<ClientProfile> = {}): ClientProfile {
  return {
    clientId,
    tenantId: "demo",
    fullName,
    email: `${clientId}@ornek.com`,
    targets,
    notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
    status: "ACTIVE",
    createdAt: "2026-11-01T09:00:00.000Z",
    updatedAt: "2026-11-01T09:00:00.000Z",
    ...extra,
  };
}

function day(adherencePct: number | null, kcal: number, water: number, sleep: number | null): DaySnapshot {
  return {
    adherencePct,
    consumedKcal: kcal,
    targetKcal: 1850,
    loggedMealsCount: adherencePct === null ? 0 : 4,
    plannedMealsCount: 5,
    waterConsumedMl: water,
    waterTargetMl: 2500,
    waterCompletionPct: Math.round((water / 2500) * 100),
    sleepDurationHours: sleep,
    sleepQuality: sleep ? 4 : null,
    supplementsTakenCount: 1,
    supplementsPlannedCount: 2,
  };
}

const clients = new Map<string, ClientProfile>([
  ["zeyna", client("zeyna", "Zeyna Çetin", { heightCm: 165, gender: "FEMALE" })],
  ["ali", client("ali", "Ali Demir", { heightCm: 181, gender: "MALE" })],
  ["selin", client("selin", "Selin Kaya")],
  ["mert", client("mert", "Mert Aydın")],
  ["deniz", client("deniz", "Deniz Yıldız", { status: "INVITED" })],
]);

const days = new Map<string, DaySnapshot | null>([
  ["zeyna", day(92, 1240, 2100, 7.75)],
  ["ali", day(88, 1610, 1800, 6.5)],
  ["selin", day(81, 1320, 2400, 8)],
  ["mert", day(64, 2410, 900, 5.5)],
  ["deniz", null],
]);

const plans = new Map<string, DietPlan>();
let foodsCache: Food[] | null = null;
const tenantFoods: Food[] = [];

async function catalog(): Promise<Food[]> {
  if (foodsCache) return foodsCache;
  const mod = (await import("../../../api/seed/foods.tr.json")) as { default: FoodSeedEntry[] };
  foodsCache = mod.default.map((e) => ({
    foodId: e.foodId,
    scope: "GLOBAL" as const,
    name: e.name,
    displayLabel: e.displayLabel,
    normalizedName: normalizeFoodName(e.name),
    category: e.category,
    weightState: e.weightState,
    requiresCooking: e.requiresCooking,
    per100g: e.per100g,
    ...(e.defaultServingG ? { defaultServingG: e.defaultServingG } : {}),
    source: e.source,
  }));
  return foodsCache;
}

const delay = <T>(value: T, ms = 180) => new Promise<T>((r) => setTimeout(() => r(value), ms));

function requireClient(clientId: string): ClientProfile {
  const c = clients.get(clientId);
  if (!c) throw new ApiError(403, "FORBIDDEN", "Bu kaynağa erişim yetkiniz yok");
  return c;
}

export function createMockApi(): ApiLike {
  return {
    me: () => delay({ sub: "demo", role: "DIETITIAN", tenantId: "demo", clientId: null, profile: null }),
    kvkkConsent: () => delay({ kvkkAcceptedAt: now() }),

    dashboard: async (date) => {
      const rows = [...clients.values()].map((c) => ({
        clientId: c.clientId,
        fullName: c.fullName,
        status: c.status,
        day: days.get(c.clientId) ?? null,
      }));
      const scores = rows.map((r) => r.day?.adherencePct).filter((v): v is number => typeof v === "number");
      return delay({
        date: date ?? TODAY,
        activeClientsCount: 42,
        pendingMealsCount: 8,
        pendingMealsCapped: false,
        avgDailyAdherencePct: scores.length ? 89 : null,
        clients: rows.sort((a, b) => (b.day?.adherencePct ?? -1) - (a.day?.adherencePct ?? -1)),
      });
    },

    listClients: async () =>
      delay({
        date: TODAY,
        items: [...clients.values()].map((c) => ({ ...c, day: days.get(c.clientId) ?? null })),
        nextCursor: null,
      }),
    getClient: async (clientId) => delay(requireClient(clientId)),
    createClient: async (input) => {
      const c = client(`c${clients.size + 1}`, input.fullName, { ...input, status: "INVITED" });
      clients.set(c.clientId, c);
      days.set(c.clientId, null);
      return delay(c, 400);
    },
    updateTargets: async (clientId, input) => {
      const c = requireClient(clientId);
      const updated = { ...c, targets: { ...c.targets, ...input }, updatedAt: now() };
      clients.set(clientId, updated);
      return delay(updated);
    },

    searchFoods: async (q, limit = 20) => {
      const prefix = normalizeFoodName(q);
      const all = [...tenantFoods, ...(await catalog())];
      return delay(
        { items: all.filter((f) => f.normalizedName.startsWith(prefix)).slice(0, limit), nextCursor: null },
        120,
      );
    },
    listFoods: async () => delay({ items: (await catalog()).slice(0, 50), nextCursor: null }),
    createFood: async (input) => {
      const food: Food = {
        foodId: `t${tenantFoods.length + 1}`,
        scope: "TENANT",
        name: input.name,
        displayLabel: input.name,
        normalizedName: normalizeFoodName(input.name),
        category: input.category,
        weightState: input.weightState,
        requiresCooking: input.requiresCooking ?? false,
        per100g: input.per100g,
      };
      tenantFoods.push(food);
      return delay(food);
    },

    publishDietPlan: async (clientId, input) => {
      requireClient(clientId);
      const previous = plans.get(clientId);
      const plan: DietPlan = {
        planId: `p${Date.now()}`,
        clientId,
        tenantId: "demo",
        title: input.title,
        startDate: input.startDate,
        ...(input.endDate ? { endDate: input.endDate } : {}),
        status: "ACTIVE",
        dailyTargets: input.dailyTargets,
        meals: [...input.meals].sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime)),
        ...(input.notes ? { notes: input.notes } : {}),
        createdAt: now(),
        updatedAt: now(),
      };
      plans.set(clientId, plan);
      return delay({ plan, archivedPlanId: previous?.planId ?? null }, 500);
    },
    activeDietPlan: async (clientId) => {
      requireClient(clientId);
      const plan = plans.get(clientId);
      if (!plan) throw new ApiError(404, "NO_ACTIVE_PLAN", "Aktif diyet planı bulunamadı");
      return delay(plan);
    },
  };
}
