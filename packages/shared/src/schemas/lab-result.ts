import { z } from "zod";
import { ReviewStatusSchema } from "../domain/enums.js";
import { IdSchema, IsoDateSchema, IsoDateTimeSchema, noteSchema } from "./common.js";

export const LabMimeTypeSchema = z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

/** `POST /api/clients/:clientId/lab-results/upload-url` — 60 sn geçerli presigned PUT. */
export const LabUploadInputSchema = z.object({
  mimeType: LabMimeTypeSchema,
  sizeBytes: z.number().int().positive(),
  testDate: IsoDateSchema,
});
export type LabUploadInput = z.infer<typeof LabUploadInputSchema>;

/** `POST /api/clients/:clientId/lab-results` */
export const CreateLabResultInputSchema = z.object({
  labId: IdSchema,
  title: z.string().trim().min(1).max(120),
  testDate: IsoDateSchema,
  fileKey: z.string().min(1).max(512),
  mimeType: LabMimeTypeSchema,
  clientNote: noteSchema(500).optional(),
});
export type CreateLabResultInput = z.infer<typeof CreateLabResultInputSchema>;

/** `POST /api/clients/:clientId/lab-results/:labId/review` — durum + değerlendirme notu. */
export const ReviewLabResultInputSchema = z.object({
  /** Tahlil kaydının anahtarı tarih içerir (SK = LAB#<tarih>#<labId>). */
  testDate: IsoDateSchema,
  status: ReviewStatusSchema,
  comment: noteSchema(2000).optional(),
});
export type ReviewLabResultInput = z.infer<typeof ReviewLabResultInputSchema>;

export const LAB_STATUS_LABELS_TR = {
  PENDING_REVIEW: "İnceleme Bekliyor",
  REVIEWED: "Değerlendirildi",
  NEEDS_REVISION: "Tekrar Gerekli",
} as const;

export const LabResultSchema = z.object({
  labId: IdSchema,
  clientId: IdSchema,
  tenantId: IdSchema,
  title: z.string(),
  testDate: IsoDateSchema,
  fileKey: z.string(),
  mimeType: LabMimeTypeSchema,
  clientNote: z.string().optional(),
  status: ReviewStatusSchema,
  dietitianComment: z.string().nullable().optional(),
  reviewedAt: IsoDateTimeSchema.nullable().optional(),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});
export type LabResult = z.infer<typeof LabResultSchema>;
