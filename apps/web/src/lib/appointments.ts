import { buildAppointmentReminderText, buildWhatsAppReminderUrl, type Appointment } from "@nutfeat/shared";
import type { PdfBranding } from "./pdf";

/** `datetime-local` değeri (tarayıcı saati) ↔ UTC ISO. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(value: string): string {
  return new Date(value).toISOString();
}

/** Danışana WhatsApp hatırlatması için hazır `wa.me` bağlantısı. */
export function whatsAppLink(
  a: Pick<Appointment, "scheduledAt" | "type" | "meetingUrl" | "location">,
  client: { name: string; phone: string | null | undefined },
  branding: PdfBranding,
): string {
  const signature = [branding.dietitianName, branding.clinicName].filter(Boolean).join(" · ");
  return buildWhatsAppReminderUrl(
    client.phone,
    buildAppointmentReminderText({
      clientName: client.name,
      dietitianName: signature,
      scheduledAt: a.scheduledAt,
      type: a.type,
      meetingUrl: a.meetingUrl ?? null,
      location: a.location ?? null,
    }),
  );
}
