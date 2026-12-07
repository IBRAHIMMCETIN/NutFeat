/**
 * DynamoDB single-table anahtar üreticileri (bkz. ürün/mimari spec §4.3).
 * Anahtar formatı tek yerde tutulur; API ve worker'lar string birleştirmez.
 */
import type { DietPlanStatus, MealType, PhotoAngle, ReviewStatus, SupplementStatus } from "./enums.js";

/** Besin kapsamı anahtar parçası: `GLOBAL` veya `TENANT#<tenantId>`. */
export type FoodScopeKey = "GLOBAL" | `TENANT#${string}`;

export const keys = {
  tenantProfile: (tenantId: string) => ({ PK: `TENANT#${tenantId}`, SK: "PROFILE" }),
  clientProfile: (tenantId: string, clientId: string) => ({
    PK: `TENANT#${tenantId}`,
    SK: `CLIENT#${clientId}`,
  }),
  clientProfileByCognitoSub: (sub: string) => ({ GSI1PK: `CLIENT_USER#${sub}`, GSI1SK: "PROFILE" }),

  clientRoot: (clientId: string) => `CLIENT#${clientId}`,
  clientDay: (clientId: string, date: string) => `CLIENT#${clientId}#${date}`,

  dietPlanSk: (startDate: string, planId: string) => `PLAN#${startDate}#${planId}`,
  /** Danışanın aktif plan işaretçisi (PK = CLIENT#<cId>); plan yayınlama transaction'ında kilit görevi görür. */
  activePlanPointerSk: () => "ACTIVE_PLAN",

  food: (scope: FoodScopeKey, foodId: string) => ({ PK: `FOOD#${scope}`, SK: `ITEM#${foodId}` }),
  foodScopeKey: (tenantId?: string): FoodScopeKey => (tenantId ? `TENANT#${tenantId}` : "GLOBAL"),
  mealSk: (mealType: MealType, mealId: string) => `MEAL#${mealType}#${mealId}`,
  summarySk: () => "SUMMARY",
  waterSk: (ts: string, waterId: string) => `WATER#${ts}#${waterId}`,
  sleepSk: () => "SLEEP",
  stepsSk: () => "STEPS",
  tanitaSk: (date: string, measurementId: string) => `TANITA#${date}#${measurementId}`,
  /** Gelişim fotoğrafı (PK = CLIENT#<cId>): tarih başına her açı için tek slot (yeniden yükleme eskisinin yerini alır). */
  photoSk: (date: string, angle: PhotoAngle) => `PHOTO#${date}#${angle}`,
  /** KVKK onay defteri (PK = CLIENT#<cId> veya TENANT#<tId>): değiştirilemez, zaman sıralı olay kaydı. */
  consentSk: (type: string, at: string, id: string) => `CONSENT#${type}#${at}#${id}`,
  labSk: (date: string, labId: string) => `LAB#${date}#${labId}`,
  supplementSk: (supplementId: string) => `SUPP#${supplementId}`,
  supplementLogSk: (supplementId: string) => `SUPP_LOG#${supplementId}`,
  /** Danışan bildirimleri (PK = CLIENT#<cId>); ters sorguyla en yeniden okunur. */
  notificationSk: (ts: string, notificationId: string) => `NOTIF#${ts}#${notificationId}`,
  /** Expo push token kaydı (PK = CLIENT#<cId>), cihaz başına bir kayıt. */
  pushTokenSk: (deviceId: string) => `PUSH#${deviceId}`,
  /** Randevu kaydı (PK = CLIENT#<cId>); diyetisyen takvimi GSI1 `TENANT#t#APPT` üzerinden okunur. */
  appointmentSk: (appointmentId: string) => `APPT#${appointmentId}`,
  /** Mesaj kaydı (PK = CLIENT#<cId>); zaman sıralı, ters sorguyla en yeniden okunur. */
  messageSk: (createdAt: string, messageId: string) => `MSG#${createdAt}#${messageId}`,
  /** Konuşma özeti (PK = CLIENT#<cId>): son mesaj + okunmamış sayaçları + okunma işaretçileri. */
  messageThreadSk: () => "MSG_THREAD",
  /** Diyetisyenin klinik notu (PK = CLIENT#<cId>); zaman sıralı, ters sorguyla en yeniden okunur. */
  clinicalNoteSk: (createdAt: string, noteId: string) => `CNOTE#${createdAt}#${noteId}`,

  gsi1: {
    allTenants: () => "ALL_TENANTS",
    foodSearch: (scope: FoodScopeKey) => `FOOD_SEARCH#${scope}`,
    foodSearchSk: (normalizedName: string, foodId: string) => `${normalizedName}#${foodId}`,
    planStatusSk: (clientId: string, status: DietPlanStatus) => `CLIENT#${clientId}#${status}`,
    tenantPlans: (tenantId: string) => `TENANT#${tenantId}#PLANS`,
    mealReview: (tenantId: string, status: ReviewStatus) => `TENANT#${tenantId}#REVIEW#${status}`,
    tenantDate: (tenantId: string, date: string) => `TENANT#${tenantId}#DATE#${date}`,
    tenantTanita: (tenantId: string) => `TENANT#${tenantId}#TANITA`,
    labReview: (tenantId: string, status: ReviewStatus) => `TENANT#${tenantId}#LAB#${status}`,
    /** Tahlil kuyruğu sıralama anahtarı: yükleme anı → danışan → tahlil. */
    labReviewSk: (createdAt: string, clientId: string, labId: string) => `${createdAt}#${clientId}#${labId}`,
    /** Kiracının randevu takvimi; SK = UTC başlangıç anı → danışan → randevu (zaman sıralı). */
    tenantAppointments: (tenantId: string) => `TENANT#${tenantId}#APPT`,
    appointmentSk: (scheduledAtUtc: string, clientId: string, appointmentId: string) =>
      `${scheduledAtUtc}#${clientId}#${appointmentId}`,
    /** Diyetisyenin konuşma kutusu; SK = son mesaj anı → danışan (en yeni konuşma sona). */
    tenantMessageThreads: (tenantId: string) => `TENANT#${tenantId}#MSG_THREADS`,
    messageThreadSk: (lastMessageAt: string, clientId: string) => `${lastMessageAt}#${clientId}`,
    tenantSupplements: (tenantId: string, status: SupplementStatus) => `TENANT#${tenantId}#SUPP#${status}`,
  },
} as const;

export const SK_PREFIX = {
  client: "CLIENT#",
  plan: "PLAN#",
  meal: "MEAL#",
  water: "WATER#",
  tanita: "TANITA#",
  photo: "PHOTO#",
  consent: "CONSENT#",
  lab: "LAB#",
  supplement: "SUPP#",
  supplementLog: "SUPP_LOG#",
  notification: "NOTIF#",
  pushToken: "PUSH#",
  appointment: "APPT#",
  message: "MSG#",
  clinicalNote: "CNOTE#",
} as const;
