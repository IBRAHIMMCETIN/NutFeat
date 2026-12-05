import { z } from "zod";
import { PhotoAngleSchema } from "../domain/enums.js";
import { YearMonthSchema, noteSchema } from "./common.js";

/** `POST /api/clients/:clientId/progress-photos` */
export const CreateProgressPhotoInputSchema = z.object({
  month: YearMonthSchema,
  angle: PhotoAngleSchema,
  weightAtPhotoKg: z.number().positive().max(400).optional(),
  imageKey: z.string().min(1).max(512),
  clientNote: noteSchema(500).optional(),
});
export type CreateProgressPhotoInput = z.infer<typeof CreateProgressPhotoInputSchema>;
