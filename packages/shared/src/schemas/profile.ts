import { z } from "zod";
import { MAX_UPLOAD_BYTES } from "../constants.js";
import { NOTIFICATION_TYPES } from "../domain/enums.js";
import { IdSchema, IsoDateTimeSchema } from "./common.js";

export const AvatarMimeTypeSchema = z.enum(["image/jpeg", "image/png", "image/webp"]);

/** `POST /api/me/avatar/upload-url` */
export const AvatarUploadInputSchema = z.object({
  mimeType: AvatarMimeTypeSchema,
  sizeBytes: z.number().int().positive(),
});
export type AvatarUploadInput = z.infer<typeof AvatarUploadInputSchema>;

/** `PUT /api/me/avatar` — yüklenen anahtar profile bağlanır; `null` fotoğrafı kaldırır. */
export const SetAvatarInputSchema = z.object({ key: z.string().min(1).max(512).nullable() });
export type SetAvatarInput = z.infer<typeof SetAvatarInputSchema>;

export const ClinicLogoMimeTypeSchema = z.enum(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]);
export type ClinicLogoMimeType = z.infer<typeof ClinicLogoMimeTypeSchema>;

/** `POST /api/me/clinic-logo/upload-url` — PNG/JPG/WebP/SVG, en fazla 2 MB. */
export const ClinicLogoUploadInputSchema = z.object({
  mimeType: ClinicLogoMimeTypeSchema,
  sizeBytes: z
    .number()
    .int()
    .positive()
    .max(MAX_UPLOAD_BYTES.CLINIC_LOGO, { message: "Logo en fazla 2 MB olabilir" }),
});
export type ClinicLogoUploadInput = z.infer<typeof ClinicLogoUploadInputSchema>;

/** `PUT /api/me/clinic-logo` — yüklenen logo profile bağlanır; `null` logoyu kaldırır. */
export const SetClinicLogoInputSchema = z.object({ key: z.string().min(1).max(512).nullable() });
export type SetClinicLogoInput = z.infer<typeof SetClinicLogoInputSchema>;

/** `PATCH /api/me/profile` — diyetisyenin görünen adı, unvanı ve klinik adı. */
export const UpdateDietitianProfileInputSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    title: z.string().trim().max(80).optional(),
    clinicName: z.string().trim().max(120).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "En az bir alan gönderilmeli" });
export type UpdateDietitianProfileInput = z.infer<typeof UpdateDietitianProfileInputSchema>;

/** Danışan ekranındaki diyetisyen kartı. */
export interface DietitianCard {
  name: string;
  title: string | null;
  clinicName: string | null;
  avatarUrl: string | null;
  /** Diyetisyenin klinik/marka logosu (kısa ömürlü URL); yüklenmediyse `null`. */
  clinicLogoUrl: string | null;
}

export const NotificationTypeSchema = z.enum(NOTIFICATION_TYPES);

export const NotificationSchema = z.object({
  notificationId: IdSchema,
  type: NotificationTypeSchema,
  title: z.string(),
  body: z.string(),
  /** Mobil uygulama içi yönlendirme (ör. `/labs`). */
  link: z.string().optional(),
  createdAt: IsoDateTimeSchema,
  readAt: IsoDateTimeSchema.optional(),
});
export type AppNotification = z.infer<typeof NotificationSchema>;
