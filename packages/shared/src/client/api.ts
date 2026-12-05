/**
 * Web paneli ve mobil uygulamanın ortak, tipli NutFeat API istemcisi (yalnızca `fetch`).
 * Kimlik: her istekte `Authorization: Bearer <ID token>`; kiracı/danışan kapsamı API'de JWT'den çözülür.
 */
import type { UserRole } from "../domain/enums.js";
import type {
  ClientProfile,
  CreateClientInput,
  KvkkConsentInput,
  UpdateClientTargetsInput,
} from "../schemas/client.js";
import type { CreateDietPlanInput, DietPlan } from "../schemas/diet-plan.js";
import type { CreateFoodInput, Food, FoodScope } from "../schemas/nutrition.js";
import type { DailySummaryMetrics } from "../schemas/summary.js";
import type {
  MealLog,
  MealPhotoUploadInput,
  ReviewMealActionRequest,
  UpsertMealLogInput,
} from "../schemas/meal-log.js";
import type { AddWaterInput, UpsertSleepInput } from "../schemas/wellness.js";

export type MealLogView = MealLog & { photoUrl: string | null };

export interface DayView {
  date: string;
  summary: DailySummaryMetrics;
  meals: MealLogView[];
  water: { amountMl: number; loggedAt: string }[];
  sleep: { durationHours: number; quality: number; bedTime?: string; wakeTime?: string } | null;
}

export interface MealPhotoUpload {
  mealId: string;
  key: string;
  uploadUrl: string;
  headers: Record<string, string>;
  expiresIn: number;
}

export interface PendingReviewItem extends MealLogView {
  clientName: string;
  day: {
    consumedKcal: number;
    targetKcal: number;
    consumedProtein: number;
    targetProtein: number;
    consumedCarbs: number;
    targetCarbs: number;
    consumedFat: number;
    targetFat: number;
    adherencePct: number | null;
  } | null;
}

export type DaySnapshot = Pick<
  DailySummaryMetrics,
  | "adherencePct"
  | "consumedKcal"
  | "targetKcal"
  | "loggedMealsCount"
  | "plannedMealsCount"
  | "waterConsumedMl"
  | "waterTargetMl"
  | "waterCompletionPct"
  | "sleepDurationHours"
  | "sleepQuality"
  | "supplementsTakenCount"
  | "supplementsPlannedCount"
>;

export interface MeResponse {
  sub: string;
  role: UserRole;
  tenantId: string | null;
  clientId: string | null;
  profile: Record<string, unknown> | ClientProfile | null;
  kvkkConsentRequired?: boolean;
}

export interface DashboardOverview {
  date: string;
  activeClientsCount: number;
  pendingMealsCount: number;
  pendingMealsCapped: boolean;
  avgDailyAdherencePct: number | null;
  clients: { clientId: string; fullName: string; status: string; day: DaySnapshot | null }[];
}

export interface ClientListResponse {
  date: string;
  items: (ClientProfile & { day: DaySnapshot | null })[];
  nextCursor: string | null;
}

export interface PageResponse<T> {
  items: T[];
  nextCursor: string | null;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: { path: string; message: string }[],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  /** Geçerli ID token'ı döner (gerekirse yeniler); oturum yoksa `null`. */
  getToken: () => Promise<string | null>;
  /** 401 alındığında (oturum düştü) çağrılır. */
  onUnauthorized?: () => void;
  fetchImpl?: typeof fetch;
}

export class ApiClient {
  constructor(private readonly options: ApiClientOptions) {}

  async request<T>(
    method: string,
    path: string,
    init: { body?: unknown; query?: Record<string, string | undefined> } = {},
  ): Promise<T> {
    const url = new URL(
      path,
      this.options.baseUrl.endsWith("/") ? this.options.baseUrl : `${this.options.baseUrl}/`,
    );
    for (const [k, v] of Object.entries(init.query ?? {}))
      if (v !== undefined && v !== "") url.searchParams.set(k, v);

    const token = await this.options.getToken();
    const headers: Record<string, string> = { Accept: "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (init.body !== undefined) headers["Content-Type"] = "application/json";

    const doFetch =
      this.options.fetchImpl ?? ((...args: Parameters<typeof fetch>) => globalThis.fetch(...args));
    const res = await doFetch(url.toString(), {
      method,
      headers,
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
    });
    const text = await res.text();
    const data: unknown = text ? JSON.parse(text) : undefined;
    if (!res.ok) {
      if (res.status === 401) this.options.onUnauthorized?.();
      const err = (
        data as { error?: { code?: string; message?: string; details?: { path: string; message: string }[] } }
      )?.error;
      throw new ApiError(
        res.status,
        err?.code ?? "HTTP_ERROR",
        err?.message ?? "İstek başarısız oldu",
        err?.details,
      );
    }
    return data as T;
  }

  me = () => this.request<MeResponse>("GET", "api/me");
  kvkkConsent = (input: KvkkConsentInput) =>
    this.request<{ kvkkAcceptedAt: string }>("POST", "api/me/kvkk-consent", { body: input });

  dashboard = (date?: string) =>
    this.request<DashboardOverview>("GET", "api/dashboard/overview", { query: { date } });

  listClients = (params: { date?: string; cursor?: string } = {}) =>
    this.request<ClientListResponse>("GET", "api/clients", { query: params });
  getClient = (clientId: string) =>
    this.request<ClientProfile>("GET", `api/clients/${encodeURIComponent(clientId)}`);
  createClient = (input: CreateClientInput) =>
    this.request<ClientProfile>("POST", "api/clients", { body: input });
  updateTargets = (clientId: string, input: UpdateClientTargetsInput) =>
    this.request<ClientProfile>("PATCH", `api/clients/${encodeURIComponent(clientId)}/targets`, {
      body: input,
    });

  searchFoods = (q: string, limit = 20) =>
    this.request<PageResponse<Food>>("GET", "api/foods", { query: { q, limit: String(limit) } });
  listFoods = (params: { scope?: FoodScope; cursor?: string; limit?: number } = {}) =>
    this.request<PageResponse<Food>>("GET", "api/foods", {
      query: {
        scope: params.scope,
        cursor: params.cursor,
        limit: params.limit ? String(params.limit) : undefined,
      },
    });
  createFood = (input: CreateFoodInput) => this.request<Food>("POST", "api/foods", { body: input });

  publishDietPlan = (clientId: string, input: CreateDietPlanInput) =>
    this.request<{ plan: DietPlan; archivedPlanId: string | null }>(
      "POST",
      `api/clients/${encodeURIComponent(clientId)}/diet-plans`,
      { body: input },
    );
  getDay = (clientId: string, date: string) =>
    this.request<DayView>("GET", `api/clients/${encodeURIComponent(clientId)}/days/${date}`);
  mealPhotoUploadUrl = (input: MealPhotoUploadInput) =>
    this.request<MealPhotoUpload>("POST", "api/meal-logs/upload-url", { body: input });
  upsertMealLog = (input: UpsertMealLogInput) =>
    this.request<{ meal: MealLogView; summary: DailySummaryMetrics }>("POST", "api/meal-logs", {
      body: input,
    });
  addWater = (clientId: string, date: string, input: AddWaterInput) =>
    this.request<{ summary: DailySummaryMetrics }>(
      "POST",
      `api/clients/${encodeURIComponent(clientId)}/days/${date}/water`,
      {
        body: input,
      },
    );
  upsertSleep = (clientId: string, date: string, input: UpsertSleepInput) =>
    this.request<{ summary: DailySummaryMetrics }>(
      "PUT",
      `api/clients/${encodeURIComponent(clientId)}/days/${date}/sleep`,
      {
        body: input,
      },
    );
  mealLogs = (clientId: string, days = 14) =>
    this.request<{ items: MealLogView[] }>("GET", `api/clients/${encodeURIComponent(clientId)}/meal-logs`, {
      query: { days: String(days) },
    });
  pendingReviews = (cursor?: string) =>
    this.request<{ items: PendingReviewItem[]; nextCursor: string | null }>("GET", "api/reviews/pending", {
      query: { cursor },
    });
  reviewHistory = (limit = 30) =>
    this.request<{ items: PendingReviewItem[]; nextCursor: string | null }>("GET", "api/reviews/history", {
      query: { limit: String(limit) },
    });
  foodsByIds = (ids: readonly string[]) =>
    this.request<PageResponse<Food>>("GET", "api/foods/by-ids", { query: { ids: ids.join(",") } });
  reviewMeal = (mealId: string, input: ReviewMealActionRequest) =>
    this.request<MealLogView>("POST", `api/meal-logs/${encodeURIComponent(mealId)}/review`, { body: input });

  activeDietPlan = (clientId: string) =>
    this.request<DietPlan>("GET", `api/clients/${encodeURIComponent(clientId)}/diet-plans/active`);
}
