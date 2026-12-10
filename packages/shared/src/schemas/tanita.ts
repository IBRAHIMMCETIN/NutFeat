import { z } from "zod";
import { IdSchema, IsoDateSchema, IsoDateTimeSchema, noteSchema } from "./common.js";

/**
 * Vücut ölçümü kaynakları: `TANITA` diyetisyenin girdiği vücut analizi (danışan düzenleyemez),
 * `SELF` danışanın evde girdiği kilo/çevre ölçümü, `CLINIC` diyetisyenin danışan adına girdiği
 * kilo/çevre ölçümü (Tanita cihazı olmadan; danışana salt okunur).
 */
export const MEASUREMENT_SOURCES = ["TANITA", "SELF", "CLINIC"] as const;
export const MeasurementSourceSchema = z.enum(MEASUREMENT_SOURCES);
export type MeasurementSource = z.infer<typeof MeasurementSourceSchema>;

/** Tanita segmental analiz: bölge başına yağ oranı (%) ve kas kütlesi (kg). */
export const SEGMENTS = ["rightArm", "leftArm", "trunk", "rightLeg", "leftLeg"] as const;
export type Segment = (typeof SEGMENTS)[number];
export const SEGMENT_LABELS_TR: Record<Segment, string> = {
  rightArm: "Sağ kol",
  leftArm: "Sol kol",
  trunk: "Gövde",
  rightLeg: "Sağ bacak",
  leftLeg: "Sol bacak",
};
const SegmentValueSchema = z.object({
  fatPct: z.number().min(0).max(80).optional(),
  muscleKg: z.number().positive().max(100).optional(),
});
export const SegmentalAnalysisSchema = z.object(
  Object.fromEntries(SEGMENTS.map((s) => [s, SegmentValueSchema.optional()])) as Record<
    Segment,
    z.ZodOptional<typeof SegmentValueSchema>
  >,
);
export type SegmentalAnalysis = z.infer<typeof SegmentalAnalysisSchema>;

const optionalFields = {
  bodyFatPct: z.number().min(0).max(80).optional(),
  muscleMassKg: z.number().positive().max(200).optional(),
  bodyWaterPct: z.number().min(0).max(100).optional(),
  waistCm: z.number().positive().max(300).optional(),
  hipCm: z.number().positive().max(300).optional(),
  bodyFatKg: z.number().min(0).max(300).optional(),
  visceralFatRating: z.number().min(0).max(60).optional(),
  bmrKcal: z.number().int().positive().max(6000).optional(),
  metabolicAge: z.number().int().min(10).max(120).optional(),
  boneMassKg: z.number().positive().max(20).optional(),
  chestCm: z.number().positive().max(300).optional(),
  armCm: z.number().positive().max(150).optional(),
  thighCm: z.number().positive().max(200).optional(),
  neckCm: z.number().positive().max(100).optional(),
  segmental: SegmentalAnalysisSchema.optional(),
};

/** Vücut ölçümünde silinebilen/düzenlenebilen tüm isteğe bağlı sayısal alanlar. */
export const OPTIONAL_MEASUREMENT_FIELDS = Object.keys(optionalFields).filter(
  (k) => k !== "segmental",
) as Exclude<keyof typeof optionalFields, "segmental">[];

/** `POST /api/clients/:clientId/tanita` — diyetisyenin girdiği Tanita vücut analizi. */
export const CreateTanitaInputSchema = z.object({
  measuredAt: IsoDateSchema,
  weightKg: z.number().positive().max(400),
  ...optionalFields,
  muscleMassKg: z.number().positive().max(200),
  bodyFatPct: z.number().min(0).max(80),
  dietitianNote: noteSchema(1000).optional(),
});
export type CreateTanitaInput = z.infer<typeof CreateTanitaInputSchema>;

/**
 * `POST /api/clients/:clientId/measurements` — kilo/çevre ölçümü (kilo zorunlu). Danışan girerse
 * kaynak `SELF` (not: `clientNote`), diyetisyen danışan adına girerse `CLINIC` (not: `dietitianNote`).
 */
export const CreateSelfMeasurementInputSchema = z.object({
  measuredAt: IsoDateSchema,
  weightKg: z.number().positive().max(400),
  bodyFatPct: optionalFields.bodyFatPct,
  muscleMassKg: optionalFields.muscleMassKg,
  bodyWaterPct: optionalFields.bodyWaterPct,
  waistCm: optionalFields.waistCm,
  hipCm: optionalFields.hipCm,
  chestCm: optionalFields.chestCm,
  armCm: optionalFields.armCm,
  thighCm: optionalFields.thighCm,
  neckCm: optionalFields.neckCm,
  clientNote: noteSchema(300).optional(),
  dietitianNote: noteSchema(1000).optional(),
});
export type CreateSelfMeasurementInput = z.infer<typeof CreateSelfMeasurementInputSchema>;

export const BodyMeasurementSchema = z.object({
  measurementId: IdSchema,
  clientId: IdSchema,
  tenantId: IdSchema,
  source: MeasurementSourceSchema,
  measuredAt: IsoDateSchema,
  weightKg: z.number().positive(),
  ...optionalFields,
  dietitianNote: z.string().optional(),
  clientNote: z.string().optional(),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema.optional(),
});
export type BodyMeasurement = z.infer<typeof BodyMeasurementSchema>;

/** Geriye dönük uyumluluk: Tanita kaydı = kaynağı TANITA olan vücut ölçümü. */
export const TanitaMeasurementSchema = BodyMeasurementSchema;
export type TanitaMeasurement = BodyMeasurement;

const nullableOptional = Object.fromEntries(
  OPTIONAL_MEASUREMENT_FIELDS.map((k) => [k, optionalFields[k].unwrap().nullable().optional()]),
) as {
  [K in (typeof OPTIONAL_MEASUREMENT_FIELDS)[number]]: z.ZodOptional<
    z.ZodNullable<ReturnType<(typeof optionalFields)[K]["unwrap"]>>
  >;
};

/**
 * `PATCH /api/clients/:clientId/measurements/:measurementId?measuredAt=` — mevcut ölçümü düzenler.
 * `null` gönderilen isteğe bağlı alan kayıttan kaldırılır; `measuredAt` değişirse kayıt yeni tarihe taşınır.
 * Tanita kayıtlarında kilo, yağ oranı ve kas kütlesi zorunlu kalır (sunucu birleşik kaydı doğrular).
 */
export const UpdateMeasurementInputSchema = z
  .object({
    measuredAt: IsoDateSchema.optional(),
    weightKg: z.number().positive().max(400).optional(),
    ...nullableOptional,
    segmental: SegmentalAnalysisSchema.nullable().optional(),
    dietitianNote: noteSchema(1000).nullable().optional(),
    clientNote: noteSchema(300).nullable().optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), {
    message: "En az bir alan gönderilmeli",
  });
export type UpdateMeasurementInput = z.infer<typeof UpdateMeasurementInputSchema>;
