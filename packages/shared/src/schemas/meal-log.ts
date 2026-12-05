import { z } from "zod";
import { MealTypeSchema, ReviewStatusSchema } from "../domain/enums.js";
import { IdSchema, IsoDateSchema, IsoDateTimeSchema, noteSchema } from "./common.js";
import { MacroTotalsSchema } from "./nutrition.js";
import { FoodMeasureSchema, PortionRefSchema, PortionSnapshotSchema } from "./portion.js";

/** Danışanın girdiği besin + gramaj. Besin değerleri sunucuda besin DB'sinden okunur. */
export const MealLogItemInputSchema = z
  .object({
    foodId: IdSchema,
    /** Gram girişi; porsiyon seçildiyse yok sayılır ve gram katalogdan hesaplanır. */
    grams: z.number().positive().max(3000).optional(),
    portion: PortionRefSchema.optional(),
  })
  .refine((i) => i.grams !== undefined || i.portion !== undefined, { message: "Gramaj veya adet seçilmeli" });
export type MealLogItemInput = z.infer<typeof MealLogItemInputSchema>;

/** Kayıtlı öğün kalemi: hesaplama anındaki değerler sabitlenir (sonradan besin değişse de log bozulmaz). */
export const MealLogItemSchema = MacroTotalsSchema.extend({
  foodId: IdSchema,
  name: z.string(),
  grams: z.number().positive(),
  portion: PortionSnapshotSchema.optional(),
  /** Miktarın birimi: içeceklerde "ml" (yoksa gram). */
  measure: FoodMeasureSchema.optional(),
});
export type MealLogItem = z.infer<typeof MealLogItemSchema>;

/** `POST /api/clients/:clientId/days/:date/meals` */
export const CreateMealLogInputSchema = z.object({
  mealType: MealTypeSchema,
  imageKey: z.string().min(1).max(512).optional(),
  items: z.array(MealLogItemInputSchema).min(1).max(30),
  clientNote: noteSchema(500).optional(),
});
export type CreateMealLogInput = z.infer<typeof CreateMealLogInputSchema>;

/** `PATCH .../meals/:mealId` */
export const UpdateMealLogInputSchema = z
  .object({
    imageKey: z.string().min(1).max(512).optional(),
    items: z.array(MealLogItemInputSchema).min(1).max(30).optional(),
    clientNote: noteSchema(500).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "Güncellenecek en az bir alan gönderilmeli" });
export type UpdateMealLogInput = z.infer<typeof UpdateMealLogInputSchema>;

/**
 * `POST .../meals/:mealId/review`
 * `comment` varsa "Yorumla ve Onayla", yoksa "Hızlı Onayla" (dietitianComment = null).
 */
export const ReviewMealInputSchema = z.object({
  comment: noteSchema(1000).optional(),
});
export type ReviewMealInput = z.infer<typeof ReviewMealInputSchema>;

export const MealLogSchema = z.object({
  mealId: IdSchema,
  clientId: IdSchema,
  tenantId: IdSchema,
  date: IsoDateSchema,
  mealType: MealTypeSchema,
  imageKey: z.string().optional(),
  thumbKey: z.string().optional(),
  items: z.array(MealLogItemSchema),
  totals: MacroTotalsSchema,
  clientNote: z.string().optional(),
  reviewStatus: ReviewStatusSchema,
  dietitianComment: z.string().nullable(),
  reviewedAt: IsoDateTimeSchema.nullable(),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});
export type MealLog = z.infer<typeof MealLogSchema>;

/** `POST /api/meal-logs/upload-url` — öğün fotoğrafı için 60 sn'lik S3 PUT URL'i. */
export const MealPhotoUploadInputSchema = z.object({
  date: IsoDateSchema,
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  sizeBytes: z.number().int().positive(),
});
export type MealPhotoUploadInput = z.infer<typeof MealPhotoUploadInputSchema>;

/**
 * `POST /api/meal-logs` — öğün kaydı oluşturma/güncelleme (aynı `mealId` tekrar gönderilirse güncellenir).
 * Kalori ve makrolar sunucuda besin kataloğundan hesaplanır; istemci yalnızca foodId + gramaj gönderir.
 */
export const UpsertMealLogInputSchema = z.object({
  date: IsoDateSchema,
  mealType: MealTypeSchema,
  mealId: IdSchema.optional(),
  imageKey: z.string().min(1).max(512).optional(),
  items: z.array(MealLogItemInputSchema).min(1).max(30),
  clientNote: noteSchema(500).optional(),
});
export type UpsertMealLogInput = z.infer<typeof UpsertMealLogInputSchema>;

/** `POST /api/meal-logs/:mealId/review` — yorum varsa "Yorumla ve Onayla", yoksa "Hızlı Onayla". */
export const ReviewMealActionInputSchema = z.object({
  clientId: IdSchema,
  date: IsoDateSchema,
  comment: noteSchema(1000).optional(),
  /** APPROVED (varsayılan): Onayla · NEEDS_REVISION: "Plana Uygun Değil" dikkat notu. */
  outcome: z.enum(["APPROVED", "NEEDS_REVISION"]).default("APPROVED"),
});
export type ReviewMealActionInput = z.infer<typeof ReviewMealActionInputSchema>;
/** İstemcinin gönderdiği gövde (outcome isteğe bağlı, varsayılan APPROVED). */
export type ReviewMealActionRequest = z.input<typeof ReviewMealActionInputSchema>;
