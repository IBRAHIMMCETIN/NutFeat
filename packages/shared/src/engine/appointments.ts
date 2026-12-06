/**
 * Randevu yardımcıları (saf fonksiyonlar): sonraki randevu seçimi, Türkçe tarih/saat biçimi
 * ve WhatsApp hatırlatma bağlantısı. Web paneli, mobil uygulama ve API aynı kuralları kullanır.
 */
import { DEFAULT_TIME_ZONE } from "../schemas/common.js";
import type { AppointmentStatus, AppointmentType } from "../schemas/appointment.js";

export interface AppointmentLike {
  scheduledAt: string;
  durationMinutes: number;
  status: AppointmentStatus;
}

/** Her ISO tarih-saati (ofsetli) aynı anı gösteren UTC `...Z` biçimine çevirir; sıralanabilir anahtar üretir. */
export function toUtcIso(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new RangeError("Geçersiz tarih-saat");
  return d.toISOString();
}

export function appointmentEndsAt(a: Pick<AppointmentLike, "scheduledAt" | "durationMinutes">): Date {
  return new Date(new Date(a.scheduledAt).getTime() + a.durationMinutes * 60_000);
}

/**
 * Yaklaşan sonraki randevu: durumu `SCHEDULED` olan ve bitiş anı henüz geçmemiş (devam eden dahil)
 * randevular içinden başlangıcı en erken olan. Yoksa `null`.
 */
export function selectNextAppointment<T extends AppointmentLike>(items: readonly T[], now: Date): T | null {
  let best: T | null = null;
  for (const a of items) {
    if (a.status !== "SCHEDULED") continue;
    if (appointmentEndsAt(a).getTime() <= now.getTime()) continue;
    if (!best || new Date(a.scheduledAt).getTime() < new Date(best.scheduledAt).getTime()) best = a;
  }
  return best;
}

/** Randevu anını Türkiye saatiyle gösterir: `{ date: "12 Aralık 2026 Cumartesi", time: "14:30" }`. */
export function formatAppointmentTr(
  scheduledAt: string,
  timeZone: string = DEFAULT_TIME_ZONE,
): { date: string; shortDate: string; time: string } {
  const d = new Date(scheduledAt);
  const date = new Intl.DateTimeFormat("tr-TR", {
    timeZone,
    day: "numeric",
    month: "long",
    year: "numeric",
    weekday: "long",
  }).format(d);
  const shortDate = new Intl.DateTimeFormat("tr-TR", {
    timeZone,
    day: "numeric",
    month: "short",
    weekday: "short",
  }).format(d);
  const time = new Intl.DateTimeFormat("tr-TR", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
  return { date, shortDate, time };
}

/**
 * Telefonu WhatsApp `wa.me` biçimine (yalnızca rakam, ülke kodlu) çevirir.
 * Türkiye numaraları: `0532…` / `532…` → `90532…`; `+` veya `00` önekli uluslararası numaralar korunur.
 * Geçerli bir numara çıkmazsa `null`.
 */
export function normalizePhoneForWhatsApp(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  let digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) {
    // Uluslararası biçim; rakamlar zaten ülke koduyla başlar.
  } else if (digits.startsWith("00")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = `9${digits}`;
  } else if (digits.length === 10 && digits.startsWith("5")) {
    digits = `90${digits}`;
  }
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

export interface AppointmentReminderInput {
  clientName: string;
  dietitianName?: string | null;
  scheduledAt: string;
  type: AppointmentType;
  meetingUrl?: string | null;
  location?: string | null;
}

/** Hazır Türkçe WhatsApp hatırlatma metni. */
export function buildAppointmentReminderText(input: AppointmentReminderInput): string {
  const { date, time } = formatAppointmentTr(input.scheduledAt);
  const firstName = input.clientName.trim().split(/\s+/)[0] || input.clientName;
  const lines = [
    `Merhaba ${firstName},`,
    `${date} saat ${time} tarihli ${input.type === "ONLINE" ? "online" : "yüz yüze"} diyet randevunuzu hatırlatmak isterim.`,
  ];
  if (input.type === "ONLINE" && input.meetingUrl) lines.push(`Görüşme linki: ${input.meetingUrl}`);
  if (input.type === "IN_PERSON" && input.location) lines.push(`Adres: ${input.location}`);
  lines.push("Herhangi bir değişiklik olursa lütfen bana bildirin. Görüşmek üzere!");
  if (input.dietitianName) lines.push(input.dietitianName);
  return lines.join("\n");
}

/** `https://wa.me/<numara>?text=…`; numara yoksa WhatsApp kişi seçtirir (`https://wa.me/?text=…`). */
export function buildWhatsAppReminderUrl(phone: string | null | undefined, text: string): string {
  const number = normalizePhoneForWhatsApp(phone);
  return `https://wa.me/${number ?? ""}?text=${encodeURIComponent(text)}`;
}
