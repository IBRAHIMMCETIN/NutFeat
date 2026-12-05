import { z } from "zod";
import { DietPlanStatusSchema, MealTypeSchema } from "../domain/enums.js";
import { IdSchema, IsoDateSchema, IsoDateTimeSchema, TimeOfDaySchema, noteSchema } from "./common.js";
import { DailyTargetsSchema, MacroTotalsSchema } from "./nutrition.js";
import { FoodMeasureSchema, PortionRefSchema, PortionSnapshotSchema } from "./portion.js";

export const PlannedMealItemSchema = z.object({
  foodId: IdSchema.optional(),
  name: z.string().trim().min(1).max(120),
  grams: z.number().positive().max(3000),
  /** Adet + boyut seçimi; gram sunucuda katalog porsiyonundan yeniden hesaplanır. */
  portion: z.union([PortionSnapshotSchema, PortionRefSchema]).optional(),
  note: noteSchema(200).optional(),
  /** Miktarın birimi: içeceklerde "ml" (sunucu katalogdan sabitler; yoksa gram). */
  measure: FoodMeasureSchema.optional(),
  /** Sunucu tarafından besin kataloğundan hesaplanır (istemcinin gönderdiği değer yok sayılır). */
  macros: MacroTotalsSchema.optional(),
});
export type PlannedMealItem = z.infer<typeof PlannedMealItemSchema>;

export const PlannedMealSchema = z.object({
  type: MealTypeSchema,
  scheduledTime: TimeOfDaySchema,
  targetKcal: z.number().int().nonnegative().max(5000),
  items: z.array(PlannedMealItemSchema).max(30),
  note: noteSchema(500).optional(),
  /** Öğündeki kataloğa bağlı besinlerin toplam kalori & makrosu (sunucu hesaplar). */
  totals: MacroTotalsSchema.optional(),
});
export type PlannedMeal = z.infer<typeof PlannedMealSchema>;

const mealsSchema = z
  .array(PlannedMealSchema)
  .min(1)
  .max(6)
  .refine((meals) => new Set(meals.map((m) => m.type)).size === meals.length, {
    message: "Her öğün tipi planda en fazla bir kez yer alabilir",
  });

/** `POST /api/clients/:clientId/diet-plans` */
export const CreateDietPlanInputSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    startDate: IsoDateSchema,
    endDate: IsoDateSchema.optional(),
    dailyTargets: DailyTargetsSchema,
    meals: mealsSchema,
    notes: noteSchema(2000).optional(),
  })
  .refine((p) => !p.endDate || p.endDate >= p.startDate, {
    message: "Bitiş tarihi başlangıç tarihinden önce olamaz",
    path: ["endDate"],
  });
export type CreateDietPlanInput = z.infer<typeof CreateDietPlanInputSchema>;

export const DietPlanSchema = z.object({
  planId: IdSchema,
  clientId: IdSchema,
  tenantId: IdSchema,
  title: z.string(),
  startDate: IsoDateSchema,
  endDate: IsoDateSchema.optional(),
  status: DietPlanStatusSchema,
  dailyTargets: DailyTargetsSchema,
  meals: z.array(PlannedMealSchema),
  notes: z.string().optional(),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
  archivedAt: IsoDateTimeSchema.optional(),
});
export type DietPlan = z.infer<typeof DietPlanSchema>;
