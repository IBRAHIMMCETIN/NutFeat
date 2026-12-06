import { z } from "zod";
import { IdSchema, IsoDateTimeSchema, noteSchema } from "./common.js";

/** Randevu türü: klinikte yüz yüze veya online görüşme. */
export const APPOINTMENT_TYPES = ["IN_PERSON", "ONLINE"] as const;
export const AppointmentTypeSchema = z.enum(APPOINTMENT_TYPES);
export type AppointmentType = z.infer<typeof AppointmentTypeSchema>;

export const APPOINTMENT_STATUSES = ["SCHEDULED", "COMPLETED", "CANCELLED"] as const;
export const AppointmentStatusSchema = z.enum(APPOINTMENT_STATUSES);
export type AppointmentStatus = z.infer<typeof AppointmentStatusSchema>;

export const APPOINTMENT_TYPE_LABELS_TR: Record<AppointmentType, string> = {
  IN_PERSON: "Yüz yüze",
  ONLINE: "Online",
};

export const APPOINTMENT_STATUS_LABELS_TR: Record<AppointmentStatus, string> = {
  SCHEDULED: "Planlandı",
  COMPLETED: "Tamamlandı",
  CANCELLED: "İptal edildi",
};

export const DEFAULT_APPOINTMENT_MINUTES = 30;

/** Online görüşme bağlantısı: yalnızca https (javascript:/data: vb. engellenir). */
const meetingUrlSchema = z
  .url({ protocol: /^https$/, message: "Görüşme linki https:// ile başlamalı" })
  .max(500);
const locationSchema = z.string().trim().min(1).max(300);
const durationSchema = z.number().int().min(5).max(480);

/** `POST /api/clients/:clientId/appointments` */
export const CreateAppointmentInputSchema = z.object({
  scheduledAt: IsoDateTimeSchema,
  durationMinutes: durationSchema.default(DEFAULT_APPOINTMENT_MINUTES),
  type: AppointmentTypeSchema,
  meetingUrl: meetingUrlSchema.optional(),
  location: locationSchema.optional(),
  notes: noteSchema(1000).optional(),
});
export type CreateAppointmentInput = z.input<typeof CreateAppointmentInputSchema>;

/**
 * `PATCH /api/clients/:clientId/appointments/:appointmentId` — tarih/saat, tür, durum veya not.
 * `null` gönderilen isteğe bağlı alan (link, adres, not) kayıttan silinir.
 */
export const UpdateAppointmentInputSchema = z
  .object({
    scheduledAt: IsoDateTimeSchema.optional(),
    durationMinutes: durationSchema.optional(),
    type: AppointmentTypeSchema.optional(),
    status: AppointmentStatusSchema.optional(),
    meetingUrl: meetingUrlSchema.nullable().optional(),
    location: locationSchema.nullable().optional(),
    notes: noteSchema(1000).nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "En az bir alan gönderilmeli" });
export type UpdateAppointmentInput = z.infer<typeof UpdateAppointmentInputSchema>;

export const AppointmentSchema = z.object({
  appointmentId: IdSchema,
  tenantId: IdSchema,
  clientId: IdSchema,
  /** Randevuyu oluşturan diyetisyenin Cognito `sub` değeri. */
  dietitianId: z.string().min(1),
  /** UTC ISO tarih-saat (`...Z`). */
  scheduledAt: IsoDateTimeSchema,
  durationMinutes: z.number().int().positive(),
  type: AppointmentTypeSchema,
  status: AppointmentStatusSchema,
  meetingUrl: z.string().optional(),
  location: z.string().optional(),
  notes: z.string().optional(),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});
export type Appointment = z.infer<typeof AppointmentSchema>;
