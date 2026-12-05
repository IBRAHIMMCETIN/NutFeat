import { z } from "zod";
import { IdSchema, IsoDateSchema, noteSchema } from "./common.js";

/** `POST /api/clients/:clientId/tanita` — yalnızca diyetisyen girer. */
export const CreateTanitaInputSchema = z.object({
  measuredAt: IsoDateSchema,
  weightKg: z.number().positive().max(400),
  muscleMassKg: z.number().positive().max(200),
  bodyFatPct: z.number().min(0).max(80),
  bodyFatKg: z.number().min(0).max(300).optional(),
  visceralFatRating: z.number().min(0).max(60).optional(),
  bmrKcal: z.number().int().positive().max(6000).optional(),
  bodyWaterPct: z.number().min(0).max(100).optional(),
  metabolicAge: z.number().int().min(10).max(120).optional(),
  dietitianNote: noteSchema(1000).optional(),
});
export type CreateTanitaInput = z.infer<typeof CreateTanitaInputSchema>;

export const TanitaMeasurementSchema = CreateTanitaInputSchema.extend({
  measurementId: IdSchema,
  clientId: IdSchema,
});
export type TanitaMeasurement = z.infer<typeof TanitaMeasurementSchema>;
