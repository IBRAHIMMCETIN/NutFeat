import { z } from "zod";
import { IdSchema, IsoDateSchema, IsoDateTimeSchema, noteSchema } from "./common.js";

/**
 * Vücut ölçümü kaynakları: `TANITA` diyetisyenin girdiği vücut analizi (danışan düzenleyemez),
 * `SELF` danışanın evde girdiği kilo/çevre ölçümü.
 */
export const MEASUREMENT_SOURCES = ["TANITA", "SELF"] as const;
export const MeasurementSourceSchema = z.enum(MEASUREMENT_SOURCES);
export type MeasurementSource = z.infer<typeof MeasurementSourceSchema>;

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
};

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

/** `POST /api/clients/:clientId/measurements` — danışanın kendi ölçümü (kilo zorunlu). */
export const CreateSelfMeasurementInputSchema = z.object({
  measuredAt: IsoDateSchema,
  weightKg: z.number().positive().max(400),
  bodyFatPct: optionalFields.bodyFatPct,
  muscleMassKg: optionalFields.muscleMassKg,
  bodyWaterPct: optionalFields.bodyWaterPct,
  waistCm: optionalFields.waistCm,
  hipCm: optionalFields.hipCm,
  clientNote: noteSchema(300).optional(),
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
});
export type BodyMeasurement = z.infer<typeof BodyMeasurementSchema>;

/** Geriye dönük uyumluluk: Tanita kaydı = kaynağı TANITA olan vücut ölçümü. */
export const TanitaMeasurementSchema = BodyMeasurementSchema;
export type TanitaMeasurement = BodyMeasurement;
