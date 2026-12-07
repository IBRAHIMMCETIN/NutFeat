import { z } from "zod";
import { ClientConsentTypeSchema, ConsentStatusSchema, ConsentTypeSchema } from "../domain/consent.js";
import { IdSchema, IsoDateTimeSchema } from "./common.js";

export const PolicyVersionSchema = z.string().trim().min(1).max(20);

/** Onay defteri kaydı (değiştirilemez olay): kim, hangi metin sürümüne, ne zaman, hangi kararı verdi. */
export const ConsentRecordSchema = z.object({
  consentId: IdSchema,
  type: ConsentTypeSchema,
  status: ConsentStatusSchema,
  policyVersion: PolicyVersionSchema,
  /** GRANTED için onay anı, WITHDRAWN için geri çekme anı. */
  acceptedAt: IsoDateTimeSchema,
  tenantId: IdSchema,
  clientId: IdSchema.optional(),
  /** İşlemi yapan Cognito kullanıcısı. */
  actorSub: z.string().min(1).max(128),
  actorRole: z.enum(["CLIENT", "DIETITIAN"]),
});
export type ConsentRecord = z.infer<typeof ConsentRecordSchema>;

/** Profilde tutulan güncel durum özeti (her tür için son karar). */
export const ConsentStateEntrySchema = z.object({
  status: ConsentStatusSchema,
  policyVersion: PolicyVersionSchema,
  at: IsoDateTimeSchema,
});
export type ConsentStateEntry = z.infer<typeof ConsentStateEntrySchema>;
export const ConsentStateSchema = z.partialRecord(ConsentTypeSchema, ConsentStateEntrySchema);
export type ConsentState = z.infer<typeof ConsentStateSchema>;

/** `POST /api/me/consents` — danışanın granüler rıza vermesi (ör. gelişim fotoğrafları). */
export const GrantConsentInputSchema = z.object({
  type: ClientConsentTypeSchema,
  policyVersion: PolicyVersionSchema,
  accepted: z.literal(true),
});
export type GrantConsentInput = z.infer<typeof GrantConsentInputSchema>;

/** `POST /api/me/consents/withdraw` — rızayı geri çekme (gelişim fotoğraflarında tüm fotoğraflar silinir). */
export const WithdrawConsentInputSchema = z.object({
  type: z.literal("PROGRESS_PHOTOS_EXPLICIT"),
});
export type WithdrawConsentInput = z.infer<typeof WithdrawConsentInputSchema>;

/** `POST /api/me/photo-privacy-pledge` — diyetisyen gizlilik taahhüdü. */
export const PhotoPrivacyPledgeInputSchema = z.object({
  policyVersion: PolicyVersionSchema,
  accepted: z.literal(true),
});
export type PhotoPrivacyPledgeInput = z.infer<typeof PhotoPrivacyPledgeInputSchema>;
