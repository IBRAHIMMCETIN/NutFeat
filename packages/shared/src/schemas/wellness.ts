import { z } from "zod";
import { TimeOfDaySchema, noteSchema } from "./common.js";

/** `POST .../days/:date/water` — +200 ml bardak, +500 ml şişe veya özel miktar. */
export const AddWaterInputSchema = z.object({
  amountMl: z.number().int().positive().max(3000),
});
export type AddWaterInput = z.infer<typeof AddWaterInputSchema>;

export const WATER_QUICK_ADD_ML = [200, 500] as const;

export const SleepQualitySchema = z.number().int().min(1).max(5);
export type SleepQuality = z.infer<typeof SleepQualitySchema>;

export const SLEEP_QUALITY_LABELS_TR: Record<number, string> = {
  1: "Çok Zayıf",
  2: "Zayıf",
  3: "Orta",
  4: "İyi",
  5: "Çok İyi",
};

/** `PUT .../days/:date/sleep` */
export const UpsertSleepInputSchema = z.object({
  durationHours: z.number().min(0).max(24),
  quality: SleepQualitySchema,
  bedTime: TimeOfDaySchema.optional(),
  wakeTime: TimeOfDaySchema.optional(),
  note: noteSchema(300).optional(),
});
export type UpsertSleepInput = z.infer<typeof UpsertSleepInputSchema>;

/** `PUT .../days/:date/steps` — günün toplam adım sayısı (hızlı artış butonları da toplamı gönderir). */
export const UpsertStepsInputSchema = z.object({
  steps: z.number().int().nonnegative().max(100000),
});
export type UpsertStepsInput = z.infer<typeof UpsertStepsInputSchema>;

export const STEPS_QUICK_ADD = [1000, 2500] as const;
