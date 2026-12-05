import { z } from "zod";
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
