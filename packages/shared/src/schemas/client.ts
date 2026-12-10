import { z } from "zod";
import {
  AllergenSchema,
  DietaryPreferenceSchema,
  MAX_DIETARY_NOTES_LENGTH,
  MAX_DISLIKED_FOODS,
  MAX_DISLIKED_FOOD_LENGTH,
} from "../domain/dietary.js";
import {
  AccountStatusSchema,
  ActivityLevelSchema,
  GenderSchema,
  NutritionGoalSchema,
} from "../domain/enums.js";
import { IdSchema, IsoDateSchema, IsoDateTimeSchema, TimeOfDaySchema } from "./common.js";
import { ConsentStateSchema } from "./consent.js";
import { DailyTargetsSchema } from "./nutrition.js";

export const MAX_MEDICAL_NOTES_LENGTH = 2000;

export const NotificationPrefsSchema = z.object({
  mealReminders: z.boolean(),
  waterReminders: z.boolean(),
  supplementReminders: z.boolean(),
  progressPhotoReminders: z.boolean(),
  dietitianComments: z.boolean(),
  quietHoursStart: TimeOfDaySchema.optional(),
  quietHoursEnd: TimeOfDaySchema.optional(),
});
export type NotificationPrefs = z.infer<typeof NotificationPrefsSchema>;

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  mealReminders: true,
  waterReminders: true,
  supplementReminders: true,
  progressPhotoReminders: true,
  dietitianComments: true,
};

/** Aynı değerin tekrarını (Türkçe büyük/küçük harf duyarsız) ayıklar; ilk yazım korunur. */
function dedupeTr<T extends string>(values: T[]): T[] {
  const seen = new Set<string>();
  return values.filter((v) => {
    const k = v.toLocaleLowerCase("tr-TR");
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export const DietaryPreferencesSchema = z.array(DietaryPreferenceSchema).max(10).transform(dedupeTr);
export const AllergensSchema = z.array(AllergenSchema).max(20).transform(dedupeTr);
export const DislikedFoodsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, { message: "Boş besin adı eklenemez" })
      .max(MAX_DISLIKED_FOOD_LENGTH, {
        message: `Besin adı en fazla ${MAX_DISLIKED_FOOD_LENGTH} karakter olabilir`,
      }),
  )
  .max(MAX_DISLIKED_FOODS, { message: `En fazla ${MAX_DISLIKED_FOODS} besin eklenebilir` })
  .transform(dedupeTr);
export const DietaryNotesSchema = z.string().trim().max(MAX_DIETARY_NOTES_LENGTH);

/**
 * Beslenme tercihleri, alerjenler ve tüketilmek istenmeyen besinler (hepsi opsiyonel, geriye dönük uyumlu).
 * Boş dizi "seçim yok" demektir; hiç beslenme tarzı yoksa "Standart" kabul edilir.
 */
export const DietaryProfileSchema = z.object({
  dietaryPreferences: DietaryPreferencesSchema.optional(),
  allergens: AllergensSchema.optional(),
  dislikedFoods: DislikedFoodsSchema.optional(),
  dietaryNotes: DietaryNotesSchema.optional(),
});
export type DietaryProfile = z.infer<typeof DietaryProfileSchema>;

export const DIETARY_PROFILE_FIELDS = [
  "dietaryPreferences",
  "allergens",
  "dislikedFoods",
  "dietaryNotes",
] as const;

export const ClientProfileSchema = z.object({
  clientId: IdSchema,
  tenantId: IdSchema,
  fullName: z.string().trim().min(1).max(120),
  email: z.email(),
  phone: z.string().trim().max(32).optional(),
  birthDate: IsoDateSchema.optional(),
  gender: GenderSchema.optional(),
  heightCm: z.number().positive().max(260).optional(),
  activityLevel: ActivityLevelSchema.optional(),
  goal: NutritionGoalSchema.optional(),
  /** Takibe başlandığındaki kilo (yoksa ilk ölçüm esas alınır). */
  startWeightKg: z.number().positive().max(400).optional(),
  targetWeightKg: z.number().positive().max(400).optional(),
  /** Klinik anamnez: kronik hastalıklar, kullanılan ilaçlar, ameliyat geçmişi vb. */
  medicalNotes: z.string().max(MAX_MEDICAL_NOTES_LENGTH).optional(),
  targets: DailyTargetsSchema,
  notificationPrefs: NotificationPrefsSchema,
  status: AccountStatusSchema,
  kvkkAcceptedAt: IsoDateTimeSchema.optional(),
  /** KVKK onay defterinin profildeki özeti: her rıza türü için son karar (bkz. CONSENT#… kayıtları). */
  consents: ConsentStateSchema.optional(),
  /** Profil fotoğrafının S3 anahtarı (görüntüleme için kısa ömürlü presigned URL üretilir). */
  avatarKey: z.string().max(512).nullable().optional(),
  ...DietaryProfileSchema.shape,
  /** Danışanın beslenme tercihleri adımını kendisi kaydettiği/atladığı an (ilk kurulum akışı). */
  dietaryCompletedAt: IsoDateTimeSchema.optional(),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});
export type ClientProfile = z.infer<typeof ClientProfileSchema>;

/** `POST /api/clients` */
export const CreateClientInputSchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  email: z.email(),
  phone: z.string().trim().max(32).optional(),
  birthDate: IsoDateSchema.optional(),
  gender: GenderSchema.optional(),
  heightCm: z.number().positive().max(260).optional(),
  activityLevel: ActivityLevelSchema.optional(),
  goal: NutritionGoalSchema.optional(),
  targets: DailyTargetsSchema,
  ...DietaryProfileSchema.shape,
});
export type CreateClientInput = z.infer<typeof CreateClientInputSchema>;

/** `GET /api/clients` */
export const ListClientsQuerySchema = z.object({
  date: IsoDateSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: z.string().max(1024).optional(),
  /** `insights`: her danışan için güncel kilo + son aktivite anı (mobil klinik modu listesi). */
  include: z.enum(["insights"]).optional(),
});
export type ListClientsQuery = z.infer<typeof ListClientsQuerySchema>;

/** `PATCH /api/clients/:clientId/targets` */
export const UpdateClientTargetsInputSchema = DailyTargetsSchema.partial().refine(
  (v) => Object.keys(v).length > 0,
  { message: "En az bir hedef alanı gönderilmeli" },
);
export type UpdateClientTargetsInput = z.infer<typeof UpdateClientTargetsInputSchema>;

const WeightKgSchema = z.number().min(20, { message: "Kilo 20–400 kg arasında olmalı" }).max(400, {
  message: "Kilo 20–400 kg arasında olmalı",
});

/** Profil güncellemesinde günlük hedeflere yazılan alanlar → `targets.<alan>`. */
export const PROFILE_TARGET_FIELDS = { dailyWaterMl: "waterMl", dailySteps: "steps" } as const;

/** Danışan doğum tarihi: bugünden ileride olamaz, 5–110 yaş aralığında olmalı. */
export const BirthDateSchema = IsoDateSchema.refine(
  (d) => {
    const today = new Date().toISOString().slice(0, 10);
    const age = Number(today.slice(0, 4)) - Number(d.slice(0, 4));
    return d <= today && age >= 5 && age <= 110;
  },
  { message: "Geçerli bir doğum tarihi girin" },
);

/**
 * `PATCH /api/clients/:clientId/profile` — danışanın demografik & hedef bilgileri.
 * Danışan kendi profilini, diyetisyen kendi kiracısındaki danışanı günceller.
 * `null` gönderilen alan profilden kaldırılır.
 */
export const UpdateClientProfileInputSchema = z
  .object({
    fullName: z.string().trim().min(2, { message: "Ad soyad en az 2 karakter olmalı" }).max(120),
    gender: GenderSchema.nullable(),
    birthDate: BirthDateSchema.nullable(),
    heightCm: z.number().min(80).max(250).nullable(),
    activityLevel: ActivityLevelSchema.nullable(),
    goal: NutritionGoalSchema.nullable(),
    phone: z.string().trim().max(32).nullable(),
    dietaryPreferences: DietaryPreferencesSchema,
    allergens: AllergensSchema,
    dislikedFoods: DislikedFoodsSchema,
    /** `null` veya boş metin notu kaldırır. */
    dietaryNotes: DietaryNotesSchema.nullable(),
    startWeightKg: WeightKgSchema.nullable(),
    targetWeightKg: WeightKgSchema.nullable(),
    /** `null` veya boş metin anamnez notunu kaldırır. */
    medicalNotes: z.string().trim().max(MAX_MEDICAL_NOTES_LENGTH).nullable(),
    /** Günlük su hedefi (ml) — profildeki `targets.waterMl` alanına yazılır. */
    dailyWaterMl: z.number().int().min(500).max(10000),
    /** Günlük adım hedefi — profildeki `targets.steps` alanına yazılır. */
    dailySteps: z.number().int().min(1000).max(100000),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: "En az bir alan gönderilmeli" });
export type UpdateClientProfileInput = z.infer<typeof UpdateClientProfileInputSchema>;

/** `PATCH /api/me/notification-prefs` */
export const UpdateNotificationPrefsInputSchema = NotificationPrefsSchema.partial();
export type UpdateNotificationPrefsInput = z.infer<typeof UpdateNotificationPrefsInputSchema>;

/** `POST /api/me/kvkk-consent` — sürüm numaralı onay kaydı. */
export const KvkkConsentInputSchema = z.object({
  disclosureVersion: z.string().trim().min(1).max(20),
  explicitConsentVersion: z.string().trim().min(1).max(20),
  accepted: z.literal(true),
  /** Kullanım Koşulları onayı (Aydınlatma Metni ile birlikte KVKK_GENERAL olarak kaydedilir). */
  termsAccepted: z.literal(true).optional(),
  /**
   * Ön işaretsiz, ayrı "Özel Nitelikli Sağlık Verilerinin İşlenmesi ve Bulut Altyapısında Barındırılması"
   * açık rızası. Eski istemciler göndermez; o durumda explicitConsentVersion onayı açık rıza sayılır.
   */
  healthDataExplicit: z.literal(true).optional(),
});
export type KvkkConsentInput = z.infer<typeof KvkkConsentInputSchema>;
