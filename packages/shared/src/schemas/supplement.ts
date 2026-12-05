import { z } from "zod";
import { SupplementFrequencySchema, SupplementStatusSchema } from "../domain/enums.js";
import { IdSchema, IsoDateSchema, TimeOfDaySchema, noteSchema } from "./common.js";

/** `POST /api/clients/:clientId/supplements` */
export const CreateSupplementInputSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    dosage: z.string().trim().min(1).max(60),
    timing: z.string().trim().min(1).max(120),
    reminderTime: TimeOfDaySchema.optional(),
    frequency: SupplementFrequencySchema,
    linkedLabResultId: IdSchema.optional(),
    startDate: IsoDateSchema,
    endDate: IsoDateSchema.optional(),
    status: SupplementStatusSchema.default("ACTIVE"),
    notes: noteSchema(1000).optional(),
  })
  .refine((s) => !s.endDate || s.endDate >= s.startDate, {
    message: "Bitiş tarihi başlangıç tarihinden önce olamaz",
    path: ["endDate"],
  });
export type CreateSupplementInput = z.infer<typeof CreateSupplementInputSchema>;

/** `POST .../days/:date/supplements/:suppId/toggle` */
export const ToggleSupplementInputSchema = z.object({
  taken: z.boolean(),
});
export type ToggleSupplementInput = z.infer<typeof ToggleSupplementInputSchema>;
