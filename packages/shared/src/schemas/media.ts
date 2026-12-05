import { z } from "zod";
import { ALLOWED_UPLOAD_MIME_TYPES, MAX_UPLOAD_BYTES, UPLOAD_MIME_TYPES_BY_KIND } from "../constants.js";
import { UploadKindSchema } from "../domain/enums.js";
import { IdSchema, IsoDateSchema, YearMonthSchema } from "./common.js";

/**
 * `POST /api/media/presign-upload`
 * MIME whitelist ve yükleme türüne göre boyut limiti burada doğrulanır.
 */
export const PresignUploadInputSchema = z
  .object({
    kind: UploadKindSchema,
    mimeType: z.enum(ALLOWED_UPLOAD_MIME_TYPES),
    sizeBytes: z.number().int().positive(),
    /** DIETITIAN için zorunlu, CLIENT için yok sayılır (JWT'deki clientId kullanılır). */
    clientId: IdSchema.optional(),
    date: IsoDateSchema.optional(),
    month: YearMonthSchema.optional(),
  })
  .superRefine((v, ctx) => {
    const allowed: readonly string[] = UPLOAD_MIME_TYPES_BY_KIND[v.kind];
    if (!allowed.includes(v.mimeType)) {
      ctx.addIssue({
        code: "custom",
        path: ["mimeType"],
        message: "Bu yükleme türü için dosya tipi desteklenmiyor",
      });
    }
    if (v.sizeBytes > MAX_UPLOAD_BYTES[v.kind]) {
      ctx.addIssue({ code: "custom", path: ["sizeBytes"], message: "Dosya boyutu limiti aşıldı" });
    }
  });
export type PresignUploadInput = z.infer<typeof PresignUploadInputSchema>;

/** `POST /api/me/push-token` */
export const RegisterPushTokenInputSchema = z.object({
  deviceId: IdSchema,
  expoPushToken: z
    .string()
    .regex(/^Expo(nent)?PushToken\[[^\]]+\]$/, { message: "Geçersiz Expo push token" }),
  platform: z.enum(["ios", "android"]),
});
export type RegisterPushTokenInput = z.infer<typeof RegisterPushTokenInputSchema>;
