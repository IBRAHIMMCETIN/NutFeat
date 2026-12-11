/**
 * `pnpm dev:mock` için bellek içi örnek API. Yalnızca arayüz geliştirme/demo içindir;
 * örnek besin kataloğu dinamik import ile ayrı parça olarak yalnızca VITE_USE_MOCK=true iken yüklenir.
 */
import {
  DEFAULT_NOTIFICATION_PREFS,
  calculateClinicalNutritionTargets,
  normalizeFoodName,
  searchFoodsByName,
  type ClientProfile,
  type DietPlan,
  type Food,
  type FoodSeedEntry,
  type Message,
  messagePreview,
} from "@nutfeat/shared";
import { ApiError, type ApiClient, type DaySnapshot, type PendingReviewItem } from "@nutfeat/shared/client";

export type ApiLike = Pick<
  ApiClient,
  | "me"
  | "kvkkConsent"
  | "dashboard"
  | "listClients"
  | "getClient"
  | "createClient"
  | "updateTargets"
  | "updateClientProfile"
  | "clinicalTargets"
  | "searchFoods"
  | "listFoods"
  | "createFood"
  | "publishDietPlan"
  | "activeDietPlan"
  | "pendingReviews"
  | "reviewMeal"
  | "reviewHistory"
  | "foodsByIds"
  | "mealLogs"
  | "daySummaries"
  | "measurements"
  | "addTanita"
  | "deleteMeasurement"
  | "labResults"
  | "progressPhotos"
  | "photoPrivacyPledge"
  | "labQueue"
  | "reviewLabResult"
  | "avatarUploadUrl"
  | "setAvatar"
  | "clinicLogoUploadUrl"
  | "setClinicLogo"
  | "removeClinicLogo"
  | "updateMyProfile"
  | "appointments"
  | "clientAppointments"
  | "createAppointment"
  | "updateAppointment"
  | "messages"
  | "sendMessage"
  | "markMessagesRead"
  | "markNotificationsSeen"
  | "messageThreads"
  | "adminOverview"
  | "adminDietitians"
  | "adminCreateDietitian"
  | "adminUpdateDietitian"
  | "adminFoods"
  | "adminCreateFood"
  | "adminUpdateFood"
>;

const notInDemo = async (): Promise<never> => {
  throw new ApiError(501, "DEMO_MODE", "Bu işlem demo modunda kullanılamıyor");
};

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
    steps: Math.round(kcal * 5),
    targetSteps: 8000,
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

const reviewDay = {
  consumedKcal: 1240,
  targetKcal: 1850,
  consumedProtein: 85,
  targetProtein: 110,
  consumedCarbs: 110,
  targetCarbs: 190,
  consumedFat: 42,
  targetFat: 62,
  adherencePct: 92,
};

let reviewed: PendingReviewItem[] = [];

let pending: PendingReviewItem[] = [
  {
    mealId: "m1",
    clientId: "zeyna",
    tenantId: "demo",
    clientName: "Zeyna Çetin",
    date: TODAY,
    mealType: "LUNCH",
    items: [
      {
        foodId: "somon-atlantik-cig",
        name: "Somon (Atlantik) (Çiğ)",
        grams: 150,
        kcal: 312,
        protein: 30.6,
        carbs: 0,
        fat: 20.1,
        fiber: 0,
      },
      {
        foodId: "avokado",
        name: "Avokado",
        grams: 60,
        kcal: 96,
        protein: 1.2,
        carbs: 5.1,
        fat: 8.8,
        fiber: 4,
      },
      {
        foodId: "roka-cig",
        name: "Roka (Çiğ)",
        grams: 50,
        kcal: 13,
        protein: 1.3,
        carbs: 1.9,
        fat: 0.4,
        fiber: 0.8,
      },
    ],
    totals: { kcal: 421, protein: 33.1, carbs: 7, fat: 29.3, fiber: 4.8 },
    reviewStatus: "PENDING_REVIEW",
    dietitianComment: null,
    reviewedAt: null,
    createdAt: `${TODAY}T13:12:00.000Z`,
    updatedAt: `${TODAY}T13:12:00.000Z`,
    photoUrl: null,
    day: reviewDay,
  },
  {
    mealId: "m2",
    clientId: "ali",
    tenantId: "demo",
    clientName: "Ali Demir",
    date: TODAY,
    mealType: "BREAKFAST",
    items: [
      {
        foodId: "yulaf-ezmesi-cig",
        name: "Yulaf Ezmesi (Çiğ)",
        grams: 50,
        kcal: 195,
        protein: 8.5,
        carbs: 33.2,
        fat: 3.5,
        fiber: 5.3,
      },
      {
        foodId: "yumurta-butun-cig",
        name: "Yumurta (Bütün) (Çiğ)",
        grams: 100,
        kcal: 143,
        protein: 12.6,
        carbs: 0.7,
        fat: 9.5,
        fiber: 0,
      },
    ],
    totals: { kcal: 338, protein: 21.1, carbs: 33.9, fat: 13, fiber: 5.3 },
    clientNote: "Yulafı sütle pişirdim.",
    reviewStatus: "PENDING_REVIEW",
    dietitianComment: null,
    reviewedAt: null,
    createdAt: `${TODAY}T08:40:00.000Z`,
    updatedAt: `${TODAY}T08:40:00.000Z`,
    photoUrl: null,
    day: { ...reviewDay, consumedKcal: 980, adherencePct: 88 },
  },
];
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
    ...(e.unit ? { unit: e.unit } : {}),
    ...(e.measure ? { measure: e.measure } : {}),
    ...(e.portions ? { portions: e.portions } : {}),
  }));
  return foodsCache;
}

const delay = <T>(value: T, ms = 180) => new Promise<T>((r) => setTimeout(() => r(value), ms));

/** Demo sohbet: danışan başına en yeniden eskiye mesajlar + diyetisyenin okunma işaretçisi. */
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const demoMessage = (
  clientId: string,
  id: string,
  senderRole: Message["senderRole"],
  text: string,
  at: string,
): Message => ({
  id,
  tenantId: "demo",
  clientId,
  dietitianId: "demo",
  senderRole,
  text,
  createdAt: at,
});
const chats = new Map<string, { items: Message[]; dietitianReadAt?: string }>([
  [
    "zeyna",
    {
      items: [
        demoMessage("zeyna", "m3", "CLIENT", "Akşam yemeğinde pilav yerine bulgur olur mu?", minutesAgo(12)),
        demoMessage(
          "zeyna",
          "m2",
          "DIETITIAN",
          "Harika gidiyorsun, su hedefini de tutturmuşsun 👏",
          minutesAgo(180),
        ),
        demoMessage("zeyna", "m1", "CLIENT", "Günaydın, kahvaltı fotoğrafımı yükledim.", minutesAgo(200)),
      ],
      dietitianReadAt: minutesAgo(190),
    },
  ],
]);

function requireClient(clientId: string): ClientProfile {
  const c = clients.get(clientId);
  if (!c) throw new ApiError(403, "FORBIDDEN", "Bu kaynağa erişim yetkiniz yok");
  return c;
}

/** Demo modunda bildirim zilinin en son açıldığı an (oturum boyunca bellekte). */
let notificationsSeenAt: string | null = null;

export function createMockApi(): ApiLike {
  return {
    me: () =>
      delay({
        sub: "demo",
        role: "DIETITIAN",
        tenantId: "demo",
        clientId: null,
        profile: null,
        notificationsSeenAt,
      }),
    markNotificationsSeen: async () => {
      notificationsSeenAt = now();
      return delay({ seenAt: notificationsSeenAt });
    },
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
        pendingMealsCount: pending.length,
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

    updateClientProfile: async (clientId, input) => {
      const c: Record<string, unknown> = { ...requireClient(clientId), updatedAt: now() };
      for (const [k, v] of Object.entries(input)) {
        if (v === null) delete c[k];
        else if (v !== undefined) c[k] = v;
      }
      clients.set(clientId, c as unknown as ClientProfile);
      return delay(c as unknown as ClientProfile);
    },
    clinicalTargets: async (clientId) => {
      const c = requireClient(clientId);
      const measurement = { measuredAt: TODAY, weightKg: 72, bodyFatPct: null, bodyFatMeasuredAt: null };
      return delay({
        referenceDate: TODAY,
        measurement,
        result: calculateClinicalNutritionTargets(c, measurement, TODAY),
      });
    },

    searchFoods: async (q, limit = 20) => {
      const all = [...tenantFoods, ...(await catalog())];
      return delay({ items: searchFoodsByName(all, q, limit), nextCursor: null }, 120);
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
    pendingReviews: async () => delay({ items: pending, nextCursor: null }),
    reviewHistory: async () => delay({ items: reviewed, nextCursor: null }),
    mealLogs: async (clientId) =>
      delay({ items: [...pending, ...reviewed].filter((m) => m.clientId === clientId) }),
    foodsByIds: async (ids) => {
      const all = [...tenantFoods, ...(await catalog())];
      return delay({ items: all.filter((f) => ids.includes(f.foodId)), nextCursor: null });
    },
    reviewMeal: async (mealId, input) => {
      const item = pending.find((p) => p.mealId === mealId) ?? reviewed.find((p) => p.mealId === mealId);
      if (!item) throw new ApiError(404, "NOT_FOUND", "Öğün kaydı bulunamadı");
      pending = pending.filter((p) => p.mealId !== mealId);
      const done = {
        ...item,
        reviewStatus:
          input.outcome === "NEEDS_REVISION" ? ("NEEDS_REVISION" as const) : ("REVIEWED" as const),
        dietitianComment: input.comment ?? null,
        reviewedAt: now(),
      };
      reviewed = [done, ...reviewed.filter((r) => r.mealId !== mealId)];
      return delay(done);
    },
    activeDietPlan: async (clientId) => {
      requireClient(clientId);
      const plan = plans.get(clientId);
      if (!plan) throw new ApiError(404, "NO_ACTIVE_PLAN", "Aktif diyet planı bulunamadı");
      return delay(plan);
    },
    daySummaries: async () => delay({ items: [], avgSteps: null }),
    measurements: async () => delay({ items: [], totalChange: {} }),
    addTanita: notInDemo,
    deleteMeasurement: notInDemo,
    labResults: async () => delay({ items: [] }),
    progressPhotos: async () => delay({ consentActive: true, sessions: [] }),
    photoPrivacyPledge: async () => delay({ acceptedAt: now() }),
    labQueue: async () => delay({ items: [], nextCursor: null }),
    reviewLabResult: notInDemo,
    avatarUploadUrl: notInDemo,
    setAvatar: notInDemo,
    clinicLogoUploadUrl: notInDemo,
    setClinicLogo: notInDemo,
    removeClinicLogo: notInDemo,
    updateMyProfile: notInDemo,
    appointments: async () => delay({ from: now(), to: now(), items: [] }),
    clientAppointments: async (clientId) => {
      // Demo: ilk danışan için yaklaşan örnek randevu (profil kartı yerleşimini göstermek için).
      if (clientId !== "zeyna") return delay({ items: [], next: null });
      const at = new Date(Date.now() + 2 * 86_400_000);
      at.setUTCHours(11, 30, 0, 0);
      const appt = {
        appointmentId: "demo-appt",
        tenantId: "demo",
        clientId,
        dietitianId: "demo",
        scheduledAt: at.toISOString(),
        durationMinutes: 45,
        type: "IN_PERSON" as const,
        status: "SCHEDULED" as const,
        location: "Nişantaşı Klinik, 2. kat",
        notes:
          "Kontrol görüşmesi: son iki haftanın Tanita sonuçları ve akşam öğünü alternatifleri konuşulacak.",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return delay({ items: [appt], next: appt });
    },
    createAppointment: notInDemo,
    updateAppointment: notInDemo,
    messages: async (clientId) => {
      requireClient(clientId);
      const chat = chats.get(clientId);
      const items = (chat?.items ?? []).map((m) =>
        m.senderRole === "CLIENT" && chat?.dietitianReadAt && chat.dietitianReadAt >= m.createdAt
          ? { ...m, readAt: chat.dietitianReadAt }
          : m,
      );
      const unread = items.filter((m) => m.senderRole === "CLIENT" && !m.readAt).length;
      return delay({ items, nextCursor: null, unread });
    },
    sendMessage: async (clientId, input) => {
      requireClient(clientId);
      const chat = chats.get(clientId) ?? { items: [] };
      const message = demoMessage(clientId, `m${Date.now()}`, "DIETITIAN", input.text.trim(), now());
      chat.items = [message, ...chat.items];
      chats.set(clientId, chat);
      return delay(message);
    },
    markMessagesRead: async (clientId) => {
      const chat = chats.get(clientId);
      if (!chat) return delay({ readAt: null });
      chat.dietitianReadAt = now();
      return delay({ readAt: chat.dietitianReadAt });
    },
    messageThreads: async () => {
      const items = [...chats.entries()]
        .filter(([, chat]) => chat.items.length > 0)
        .map(([clientId, chat]) => {
          const last = chat.items[0]!;
          const unreadByDietitian = chat.items.filter(
            (m) =>
              m.senderRole === "CLIENT" && !(chat.dietitianReadAt && chat.dietitianReadAt >= m.createdAt),
          ).length;
          return {
            tenantId: "demo",
            clientId,
            dietitianId: "demo",
            clientName: clients.get(clientId)?.fullName ?? "Danışan",
            lastMessageAt: last.createdAt,
            lastMessageText: messagePreview(last.text),
            lastSenderRole: last.senderRole,
            unreadByDietitian,
            unreadByClient: 0,
          };
        })
        .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
      return delay({ items, totalUnread: items.reduce((s, t) => s + t.unreadByDietitian, 0) });
    },
    adminOverview: notInDemo,
    adminDietitians: async () => delay({ items: [] }),
    adminCreateDietitian: notInDemo,
    adminUpdateDietitian: notInDemo,
    adminFoods: async () => delay({ items: [], nextCursor: null }),
    adminCreateFood: notInDemo,
    adminUpdateFood: notInDemo,
  };
}
