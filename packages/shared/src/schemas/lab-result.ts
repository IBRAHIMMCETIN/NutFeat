import { z } from "zod";
import { IsoDateSchema, noteSchema } from "./common.js";

export const LabMimeTypeSchema = z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

/** `POST /api/clients/:clientId/lab-results` */
export const CreateLabResultInputSchema = z.object({
  title: z.string().trim().min(1).max(120),
  testDate: IsoDateSchema,
  fileKey: z.string().min(1).max(512),
  mimeType: LabMimeTypeSchema,
  clientNote: noteSchema(500).optional(),
});
export type CreateLabResultInput = z.infer<typeof CreateLabResultInputSchema>;

/** `POST .../lab-results/:labId/review` */
export const ReviewLabResultInputSchema = z.object({
  comment: noteSchema(2000),
});
export type ReviewLabResultInput = z.infer<typeof ReviewLabResultInputSchema>;
