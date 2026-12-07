import { z } from "zod";
import { IdSchema, IsoDateTimeSchema } from "./common.js";

/** Klinik not azami uzunluğu (diyetisyenin danışana özel, danışanın göremediği seans notu). */
export const CLINICAL_NOTE_MAX_LENGTH = 4000;

/** `POST /api/clients/:clientId/clinical-notes` */
export const CreateClinicalNoteInputSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, { message: "Not boş olamaz" })
    .max(CLINICAL_NOTE_MAX_LENGTH, { message: `Not en fazla ${CLINICAL_NOTE_MAX_LENGTH} karakter olabilir` }),
});
export type CreateClinicalNoteInput = z.infer<typeof CreateClinicalNoteInputSchema>;

/**
 * Klinik not (PK = CLIENT#<cId>, SK = CNOTE#<createdAt>#<id>). Yalnızca danışanın bağlı olduğu
 * kiracının diyetisyeni okuyup yazar; danışan rolü bu kayıtlara erişemez.
 */
export const ClinicalNoteSchema = z.object({
  id: IdSchema,
  tenantId: IdSchema,
  clientId: IdSchema,
  authorSub: z.string().min(1).max(128),
  text: z.string().min(1).max(CLINICAL_NOTE_MAX_LENGTH),
  createdAt: IsoDateTimeSchema,
});
export type ClinicalNote = z.infer<typeof ClinicalNoteSchema>;
