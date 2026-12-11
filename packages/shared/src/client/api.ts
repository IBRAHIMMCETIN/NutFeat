/**
 * Web paneli ve mobil uygulamanın ortak, tipli NutFeat API istemcisi (yalnızca `fetch`).
 * Kimlik: her istekte `Authorization: Bearer <ID token>`; kiracı/danışan kapsamı API'de JWT'den çözülür.
 */
import type { PhotoAngle, UserRole } from "../domain/enums.js";
import type { ProgressPhotoEligibility } from "../engine/consent.js";
import type {
  ConsentRecord,
  ConsentState,
  GrantConsentInput,
  PhotoPrivacyPledgeInput,
  WithdrawConsentInput,
} from "../schemas/consent.js";
import type {
  CreateProgressPhotoInput,
  ProgressPhotoSession,
  ProgressPhotoUploadInput,
  ProgressPhotoView,
} from "../schemas/progress-photo.js";
import type {
  ClientProfile,
  CreateClientInput,
  KvkkConsentInput,
  UpdateClientProfileInput,
  UpdateClientTargetsInput,
} from "../schemas/client.js";
import type { ClinicalMeasurementInput, ClinicalNutritionResult } from "../engine/clinical.js";
import type { CreateDietPlanInput, DietPlan } from "../schemas/diet-plan.js";
import type { CreateFoodInput, Food, FoodScope } from "../schemas/nutrition.js";
import type { DailySummaryMetrics } from "../schemas/summary.js";
import type {
  MealLog,
  MealPhotoUploadInput,
  ReviewMealActionRequest,
  UpsertMealLogInput,
} from "../schemas/meal-log.js";
import type { AddWaterInput, UpsertSleepInput, UpsertStepsInput } from "../schemas/wellness.js";
import type {
  BodyMeasurement,
  CreateSelfMeasurementInput,
  CreateTanitaInput,
  UpdateMeasurementInput,
} from "../schemas/tanita.js";
import type {
  CreateLabResultInput,
  LabResult,
  LabUploadInput,
  ReviewLabResultInput,
} from "../schemas/lab-result.js";
import type {
  AppNotification,
  AvatarUploadInput,
  ClinicLogoUploadInput,
  DietitianCard,
  UpdateDietitianProfileInput,
} from "../schemas/profile.js";
import type {
  AdminCreateFoodInput,
  AdminOverview,
  AdminUpdateFoodInput,
  CreateDietitianInput,
  DietitianSummary,
  UpdateDietitianInput,
} from "../schemas/admin.js";
import type { NotificationPrefs, UpdateNotificationPrefsInput } from "../schemas/client.js";
import type { RegisterPushTokenInput } from "../schemas/media.js";
import type { MeasurementDeltas } from "../engine/tanita.js";
import type { ReviewStatus } from "../domain/enums.js";
import type { Appointment, CreateAppointmentInput, UpdateAppointmentInput } from "../schemas/appointment.js";
import type { ClinicalNote, CreateClinicalNoteInput } from "../schemas/clinical-note.js";
import type { Message, MessagesPage, MessageThreadSummary, SendMessageInput } from "../schemas/message.js";

/** `GET /api/appointments` — takvim satırı (WhatsApp hatırlatması için danışan adı/telefonu dahil). */
export type AppointmentWithClient = Appointment & {
  clientName: string;
  clientPhone: string | null;
  clientAvatarUrl: string | null;
};

export interface ClientAppointmentsResponse {
  items: Appointment[];
  /** Yaklaşan sonraki (planlı, bitmemiş) randevu. */
  next: Appointment | null;
}

export type MeasurementView = BodyMeasurement & { delta: MeasurementDeltas };

export type ClientDetail = ClientProfile & { avatarUrl?: string | null };

/** `GET /api/clients/:clientId/clinical-targets` */
export interface ClinicalTargetsResponse {
  referenceDate: string;
  measurement: (ClinicalMeasurementInput & { measuredAt: string; bodyFatMeasuredAt: string | null }) | null;
  result: ClinicalNutritionResult;
}

export interface MeasurementsResponse {
  items: MeasurementView[];
  totalChange: MeasurementDeltas;
}

export type LabResultView = LabResult & { fileUrl: string | null };
export type LabQueueItem = LabResultView & { clientName: string; clientAvatarUrl: string | null };

export interface UploadTicket {
  key: string;
  uploadUrl: string;
  headers: Record<string, string>;
  expiresIn: number;
}

export interface DaySummaryRow extends DaySnapshot {
  date: string;
}

/** `GET /api/clients/:clientId/summaries` — günlük satırlar + dönem ortalaması. */
export interface DaySummariesResponse {
  items: DaySummaryRow[];
  /** Adım girilen günlerin ortalaması (tam sayı); hiç adım kaydı yoksa `null`. */
  avgSteps: number | null;
}

export type MealLogView = MealLog & { photoUrl: string | null };

export interface DayView {
  date: string;
  summary: DailySummaryMetrics;
  meals: MealLogView[];
  water: { amountMl: number; loggedAt: string }[];
  sleep: {
    durationHours: number;
    quality: number | null;
    bedTime?: string;
    wakeTime?: string;
    /** `HEALTH_SYNC`: Apple Health / Health Connect'ten otomatik geldi; `MANUAL`: danışan girdi. */
    source?: "MANUAL" | "HEALTH_SYNC";
  } | null;
  /** Günün toplam adım sayısı (kayıt yoksa `null`). */
  steps: number | null;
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
  clientAvatarUrl?: string | null;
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
  | "steps"
  | "targetSteps"
  | "supplementsTakenCount"
  | "supplementsPlannedCount"
>;

/** `PATCH /api/me/profile` yanıtı: kaydedilen güncel diyetisyen profili. */
export interface DietitianProfileUpdate {
  name: string | null;
  title: string | null;
  clinicName: string | null;
  avatarUrl: string | null;
  clinicLogoUrl: string | null;
}

export interface MeResponse {
  sub: string;
  role: UserRole;
  tenantId: string | null;
  clientId: string | null;
  /**
   * Veritabanındaki güncel görünen ad (diyetisyen: kiracı profili `name`, danışan: `fullName`).
   * Cognito ID token'ındaki `name` claim'i profil güncellemesinden sonra eskiyebilir; arayüz bunu öncelemelidir.
   */
  displayName?: string | null;
  profile: Record<string, unknown> | ClientProfile | null;
  kvkkConsentRequired?: boolean;
  /** Yalnızca CLIENT: beslenme tercihleri & alerjenler ilk kurulum adımı bekleniyor. */
  dietaryOnboardingRequired?: boolean;
  /** Oturumdaki kullanıcının profil fotoğrafı (kısa ömürlü URL). */
  avatarUrl?: string | null;
  /** Yalnızca DIETITIAN: PDF antetinde kullanılan klinik/marka logosu (kısa ömürlü URL). */
  clinicLogoUrl?: string | null;
  /** Yalnızca CLIENT: bağlı diyetisyenin kartı. */
  dietitian?: DietitianCard | null;
  /** Yalnızca CLIENT: KVKK onay defterinin güncel özeti. */
  consents?: ConsentState;
  consentPolicyVersion?: string;
  /** Yalnızca CLIENT: gelişim fotoğrafı modülü durumu (ayrı açık rıza + 18 yaş kontrolü). */
  progressPhotos?: { consentGranted: boolean; eligibility: ProgressPhotoEligibility };
  /** Yalnızca DIETITIAN: danışan fotoğraflarını ilk görüntülemeden önce gizlilik taahhüdü gerekli mi? */
  photoPledgeRequired?: boolean;
  /** Yalnızca DIETITIAN: bildirim zilinin en son açıldığı an (`null`: hiç açılmadı). */
  notificationsSeenAt?: string | null;
}

export interface ProgressPhotoUploadTicket {
  photoId: string;
  key: string;
  uploadUrl: string;
  headers: Record<string, string>;
  expiresIn: number;
}

export interface ProgressPhotosResponse {
  consentActive: boolean;
  sessions: ProgressPhotoSession[];
}

export interface ConsentsResponse {
  policyVersion: string;
  state: ConsentState;
  history: ConsentRecord[];
}

export interface DashboardOverview {
  date: string;
  activeClientsCount: number;
  pendingMealsCount: number;
  pendingMealsCapped: boolean;
  avgDailyAdherencePct: number | null;
  clients: {
    clientId: string;
    fullName: string;
    status: string;
    avatarUrl?: string | null;
    day: DaySnapshot | null;
  }[];
}

/** `GET /api/clients?include=insights` ile gelen danışan kartı özeti. */
export interface ClientInsights {
  /** En son ölçümdeki (Tanita veya ev) kilo; ölçüm yoksa `null`. */
  latestWeightKg: number | null;
  /** Son 7 gündeki en son günlük kayıt güncellemesi (öğün/su/uyku/adım); yoksa `null`. */
  lastActivityAt: string | null;
}

export interface ClientListResponse {
  date: string;
  items: (ClientProfile & {
    day: DaySnapshot | null;
    avatarUrl?: string | null;
    insights?: ClientInsights;
  })[];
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
  consents = () => this.request<ConsentsResponse>("GET", "api/me/consents");
  grantConsent = (input: GrantConsentInput) =>
    this.request<{ state: ConsentState }>("POST", "api/me/consents", { body: input });
  /** Gelişim fotoğrafı rızasını geri çeker; tüm fotoğraflar kalıcı olarak silinir. */
  withdrawConsent = (input: WithdrawConsentInput) =>
    this.request<{ state: ConsentState; deletedRecords: number; deletedObjects: number }>(
      "POST",
      "api/me/consents/withdraw",
      { body: input },
    );
  photoPrivacyPledge = (input: PhotoPrivacyPledgeInput) =>
    this.request<{ acceptedAt: string }>("POST", "api/me/photo-privacy-pledge", { body: input });

  // --- Gelişim fotoğrafları (Önden / Yandan / Arkadan) ---
  progressPhotos = (clientId: string) =>
    this.request<ProgressPhotosResponse>(
      "GET",
      `api/clients/${encodeURIComponent(clientId)}/progress-photos`,
    );
  progressPhotoUploadUrl = (clientId: string, input: ProgressPhotoUploadInput) =>
    this.request<ProgressPhotoUploadTicket>(
      "POST",
      `api/clients/${encodeURIComponent(clientId)}/progress-photos/upload-url`,
      { body: input },
    );
  createProgressPhoto = (clientId: string, input: CreateProgressPhotoInput) =>
    this.request<ProgressPhotoView>("POST", `api/clients/${encodeURIComponent(clientId)}/progress-photos`, {
      body: input,
    });
  deleteProgressPhoto = (clientId: string, date: string, angle: PhotoAngle) =>
    this.request<{ deleted: true }>(
      "DELETE",
      `api/clients/${encodeURIComponent(clientId)}/progress-photos/${date}/${angle}`,
    );
  deleteAllProgressPhotos = (clientId: string) =>
    this.request<{ deletedRecords: number; deletedObjects: number }>(
      "DELETE",
      `api/clients/${encodeURIComponent(clientId)}/progress-photos`,
    );

  dashboard = (date?: string) =>
    this.request<DashboardOverview>("GET", "api/dashboard/overview", { query: { date } });

  listClients = (params: { date?: string; cursor?: string; include?: "insights" } = {}) =>
    this.request<ClientListResponse>("GET", "api/clients", { query: params });
  getClient = (clientId: string) =>
    this.request<ClientDetail>("GET", `api/clients/${encodeURIComponent(clientId)}`);
  updateClientProfile = (clientId: string, input: UpdateClientProfileInput) =>
    this.request<ClientDetail>("PATCH", `api/clients/${encodeURIComponent(clientId)}/profile`, {
      body: input,
    });
  clinicalTargets = (clientId: string) =>
    this.request<ClinicalTargetsResponse>(
      "GET",
      `api/clients/${encodeURIComponent(clientId)}/clinical-targets`,
    );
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
  upsertSteps = (clientId: string, date: string, input: UpsertStepsInput) =>
    this.request<{ summary: DailySummaryMetrics }>(
      "PUT",
      `api/clients/${encodeURIComponent(clientId)}/days/${date}/steps`,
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

  daySummaries = (clientId: string, days = 7) =>
    this.request<DaySummariesResponse>("GET", `api/clients/${encodeURIComponent(clientId)}/summaries`, {
      query: { days: String(days) },
    });

  // --- Ölçümler & Tanita ---
  measurements = (clientId: string) =>
    this.request<MeasurementsResponse>("GET", `api/clients/${encodeURIComponent(clientId)}/measurements`);
  addSelfMeasurement = (clientId: string, input: CreateSelfMeasurementInput) =>
    this.request<BodyMeasurement>("POST", `api/clients/${encodeURIComponent(clientId)}/measurements`, {
      body: input,
    });
  addTanita = (clientId: string, input: CreateTanitaInput) =>
    this.request<BodyMeasurement>("POST", `api/clients/${encodeURIComponent(clientId)}/tanita`, {
      body: input,
    });
  /** Mevcut ölçümü düzenler (`measuredAt`: kaydın şu anki ölçüm tarihi). */
  updateMeasurement = (
    clientId: string,
    measurementId: string,
    measuredAt: string,
    input: UpdateMeasurementInput,
  ) =>
    this.request<BodyMeasurement>(
      "PATCH",
      `api/clients/${encodeURIComponent(clientId)}/measurements/${encodeURIComponent(measurementId)}`,
      { query: { measuredAt }, body: input },
    );
  deleteMeasurement = (clientId: string, measurementId: string, measuredAt: string) =>
    this.request<void>(
      "DELETE",
      `api/clients/${encodeURIComponent(clientId)}/measurements/${encodeURIComponent(measurementId)}`,
      { query: { measuredAt } },
    );

  // --- Tahliller ---
  labUploadUrl = (clientId: string, input: LabUploadInput) =>
    this.request<UploadTicket & { labId: string }>(
      "POST",
      `api/clients/${encodeURIComponent(clientId)}/lab-results/upload-url`,
      { body: input },
    );
  createLabResult = (clientId: string, input: CreateLabResultInput) =>
    this.request<LabResultView>("POST", `api/clients/${encodeURIComponent(clientId)}/lab-results`, {
      body: input,
    });
  labResults = (clientId: string) =>
    this.request<{ items: LabResultView[] }>(
      "GET",
      `api/clients/${encodeURIComponent(clientId)}/lab-results`,
    );
  labQueue = (status: ReviewStatus = "PENDING_REVIEW", cursor?: string) =>
    this.request<{ items: LabQueueItem[]; nextCursor: string | null }>("GET", "api/lab-results", {
      query: { status, cursor },
    });
  reviewLabResult = (clientId: string, labId: string, input: ReviewLabResultInput) =>
    this.request<LabResultView>(
      "POST",
      `api/clients/${encodeURIComponent(clientId)}/lab-results/${encodeURIComponent(labId)}/review`,
      { body: input },
    );

  // --- Profil fotoğrafı & profil ---
  avatarUploadUrl = (input: AvatarUploadInput) =>
    this.request<UploadTicket>("POST", "api/me/avatar/upload-url", { body: input });
  setAvatar = (key: string | null) =>
    this.request<{ avatarUrl: string | null }>("PUT", "api/me/avatar", { body: { key } });
  clinicLogoUploadUrl = (input: ClinicLogoUploadInput) =>
    this.request<UploadTicket>("POST", "api/me/clinic-logo/upload-url", { body: input });
  setClinicLogo = (key: string | null) =>
    this.request<{ clinicLogoUrl: string | null }>("PUT", "api/me/clinic-logo", { body: { key } });
  removeClinicLogo = () => this.request<{ clinicLogoUrl: null }>("DELETE", "api/me/clinic-logo");
  updateMyProfile = (input: UpdateDietitianProfileInput) =>
    this.request<DietitianProfileUpdate>("PATCH", "api/me/profile", { body: input });

  // --- Bildirimler ---
  notifications = () =>
    this.request<{ items: AppNotification[]; unreadCount: number }>("GET", "api/me/notifications");
  markNotificationsRead = () =>
    this.request<{ updated: number }>("POST", "api/me/notifications/read", { body: {} });
  /** Diyetisyen: bildirim zili açıldı, okunmamış sayaç sıfırlanır. */
  markNotificationsSeen = () =>
    this.request<{ seenAt: string }>("POST", "api/me/notifications/seen", { body: {} });
  registerPushToken = (input: RegisterPushTokenInput) =>
    this.request<{ ok: true }>("POST", "api/me/push-token", { body: input });
  updateNotificationPrefs = (input: UpdateNotificationPrefsInput) =>
    this.request<NotificationPrefs>("PATCH", "api/me/notification-prefs", { body: input });

  // --- Randevular ---
  appointments = (params: { from?: string; to?: string } = {}) =>
    this.request<{ from: string; to: string; items: AppointmentWithClient[] }>("GET", "api/appointments", {
      query: params,
    });
  clientAppointments = (clientId: string) =>
    this.request<ClientAppointmentsResponse>(
      "GET",
      `api/clients/${encodeURIComponent(clientId)}/appointments`,
    );
  createAppointment = (clientId: string, input: CreateAppointmentInput) =>
    this.request<Appointment>("POST", `api/clients/${encodeURIComponent(clientId)}/appointments`, {
      body: input,
    });
  updateAppointment = (clientId: string, appointmentId: string, input: UpdateAppointmentInput) =>
    this.request<Appointment>(
      "PATCH",
      `api/clients/${encodeURIComponent(clientId)}/appointments/${encodeURIComponent(appointmentId)}`,
      { body: input },
    );

  // --- Mesajlaşma ---
  messages = (clientId: string, params: { limit?: number; cursor?: string } = {}) =>
    this.request<MessagesPage>("GET", `api/clients/${encodeURIComponent(clientId)}/messages`, {
      query: {
        ...(params.limit ? { limit: String(params.limit) } : {}),
        ...(params.cursor ? { cursor: params.cursor } : {}),
      },
    });
  sendMessage = (clientId: string, input: SendMessageInput) =>
    this.request<Message>("POST", `api/clients/${encodeURIComponent(clientId)}/messages`, { body: input });
  markMessagesRead = (clientId: string) =>
    this.request<{ readAt: string | null }>(
      "PATCH",
      `api/clients/${encodeURIComponent(clientId)}/messages/read`,
    );
  messageThreads = () =>
    this.request<{ items: MessageThreadSummary[]; totalUnread: number }>("GET", "api/messages/threads");

  // --- Klinik notlar (yalnızca diyetisyen) ---
  clinicalNotes = (clientId: string, params: { limit?: number; cursor?: string } = {}) =>
    this.request<PageResponse<ClinicalNote>>(
      "GET",
      `api/clients/${encodeURIComponent(clientId)}/clinical-notes`,
      {
        query: {
          ...(params.limit ? { limit: String(params.limit) } : {}),
          ...(params.cursor ? { cursor: params.cursor } : {}),
        },
      },
    );
  createClinicalNote = (clientId: string, input: CreateClinicalNoteInput) =>
    this.request<ClinicalNote>("POST", `api/clients/${encodeURIComponent(clientId)}/clinical-notes`, {
      body: input,
    });

  // --- Super Admin ---
  adminOverview = () => this.request<AdminOverview>("GET", "api/admin/overview");
  adminDietitians = () => this.request<{ items: DietitianSummary[] }>("GET", "api/admin/dietitians");
  adminCreateDietitian = (input: CreateDietitianInput) =>
    this.request<DietitianSummary>("POST", "api/admin/dietitians", { body: input });
  adminUpdateDietitian = (tenantId: string, input: UpdateDietitianInput) =>
    this.request<DietitianSummary>("PATCH", `api/admin/dietitians/${encodeURIComponent(tenantId)}`, {
      body: input,
    });
  adminFoods = (params: { q?: string; cursor?: string } = {}) =>
    this.request<PageResponse<Food>>("GET", "api/admin/foods", { query: params });
  adminCreateFood = (input: AdminCreateFoodInput) =>
    this.request<Food>("POST", "api/admin/foods", { body: input });
  adminUpdateFood = (foodId: string, input: AdminUpdateFoodInput) =>
    this.request<Food>("PATCH", `api/admin/foods/${encodeURIComponent(foodId)}`, { body: input });
}
