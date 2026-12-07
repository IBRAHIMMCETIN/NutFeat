import { z } from "zod";
import { MAX_UPLOAD_BYTES, UPLOAD_MIME_TYPES_BY_KIND } from "../constants.js";
import { PhotoAngleSchema } from "../domain/enums.js";
import { IdSchema, IsoDateSchema, IsoDateTimeSchema } from "./common.js";

const ProgressPhotoMimeSchema = z.enum(UPLOAD_MIME_TYPES_BY_KIND.PROGRESS_PHOTO);

/** Kayıt grubunun isteğe bağlı etiketi (ör. "Başlangıç", "Hafta 4"). */
export const ProgressPhotoLabelSchema = z.string().trim().min(1).max(40);

/**
 * `POST /api/clients/:clientId/progress-photos/upload-url` — 5 dk geçerli presigned PUT.
 * Tarih + açı bir slottur; aynı slota yeniden yükleme eski fotoğrafın yerini alır.
 */
export const ProgressPhotoUploadInputSchema = z.object({
  date: IsoDateSchema,
  angle: PhotoAngleSchema,
  mimeType: ProgressPhotoMimeSchema,
  sizeBytes: z
    .number()
    .int()
    .positive()
    .max(MAX_UPLOAD_BYTES.PROGRESS_PHOTO, { message: "Dosya boyutu limiti aşıldı" }),
});
export type ProgressPhotoUploadInput = z.infer<typeof ProgressPhotoUploadInputSchema>;

/** `POST /api/clients/:clientId/progress-photos` — yüklenen dosyayı slota bağlar. */
export const CreateProgressPhotoInputSchema = z.object({
  photoId: IdSchema,
  date: IsoDateSchema,
  angle: PhotoAngleSchema,
  imageKey: z.string().min(1).max(512),
  mimeType: ProgressPhotoMimeSchema,
  label: ProgressPhotoLabelSchema.optional(),
});
export type CreateProgressPhotoInput = z.infer<typeof CreateProgressPhotoInputSchema>;

export const ProgressPhotoSchema = z.object({
  photoId: IdSchema,
  clientId: IdSchema,
  tenantId: IdSchema,
  date: IsoDateSchema,
  angle: PhotoAngleSchema,
  imageKey: z.string().min(1).max(512),
  mimeType: ProgressPhotoMimeSchema,
  label: ProgressPhotoLabelSchema.optional(),
  createdAt: IsoDateTimeSchema,
});
export type ProgressPhoto = z.infer<typeof ProgressPhotoSchema>;

/** API yanıtı: 10 dk geçerli görüntüleme bağlantısı eklenmiş fotoğraf. */
export type ProgressPhotoView = ProgressPhoto & { url: string; urlExpiresIn: number };

/** Tarih bazlı kayıt grubu (Önden / Yandan / Arkadan slotları). */
export interface ProgressPhotoSession {
  date: string;
  label?: string;
  photos: Partial<Record<z.infer<typeof PhotoAngleSchema>, ProgressPhotoView>>;
}
