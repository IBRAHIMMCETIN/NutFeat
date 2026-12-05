import { z } from "zod";
import { AccountStatusSchema, GenderSchema } from "../domain/enums.js";
import { IdSchema, IsoDateSchema, IsoDateTimeSchema, TimeOfDaySchema } from "./common.js";
import { DailyTargetsSchema } from "./nutrition.js";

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

export const ClientProfileSchema = z.object({
  clientId: IdSchema,
  tenantId: IdSchema,
  fullName: z.string().trim().min(1).max(120),
  email: z.email(),
  phone: z.string().trim().max(32).optional(),
  birthDate: IsoDateSchema.optional(),
  gender: GenderSchema.optional(),
  heightCm: z.number().positive().max(260).optional(),
  targets: DailyTargetsSchema,
  notificationPrefs: NotificationPrefsSchema,
  status: AccountStatusSchema,
  kvkkAcceptedAt: IsoDateTimeSchema.optional(),
  /** Profil fotoğrafının S3 anahtarı (görüntüleme için kısa ömürlü presigned URL üretilir). */
  avatarKey: z.string().max(512).nullable().optional(),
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
  targets: DailyTargetsSchema,
});
export type CreateClientInput = z.infer<typeof CreateClientInputSchema>;

/** `GET /api/clients` */
export const ListClientsQuerySchema = z.object({
  date: IsoDateSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: z.string().max(1024).optional(),
});
export type ListClientsQuery = z.infer<typeof ListClientsQuerySchema>;

/** `PATCH /api/clients/:clientId/targets` */
export const UpdateClientTargetsInputSchema = DailyTargetsSchema.partial().refine(
  (v) => Object.keys(v).length > 0,
  { message: "En az bir hedef alanı gönderilmeli" },
);
export type UpdateClientTargetsInput = z.infer<typeof UpdateClientTargetsInputSchema>;

/** `PATCH /api/me/notification-prefs` */
export const UpdateNotificationPrefsInputSchema = NotificationPrefsSchema.partial();
export type UpdateNotificationPrefsInput = z.infer<typeof UpdateNotificationPrefsInputSchema>;

/** `POST /api/me/kvkk-consent` — sürüm numaralı onay kaydı. */
export const KvkkConsentInputSchema = z.object({
  disclosureVersion: z.string().trim().min(1).max(20),
  explicitConsentVersion: z.string().trim().min(1).max(20),
  accepted: z.literal(true),
});
export type KvkkConsentInput = z.infer<typeof KvkkConsentInputSchema>;
