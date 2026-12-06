import { describe, expect, it } from "vitest";
import {
  CreateAppointmentInputSchema,
  UpdateAppointmentInputSchema,
  buildAppointmentReminderText,
  buildWhatsAppReminderUrl,
  formatAppointmentTr,
  normalizePhoneForWhatsApp,
  selectNextAppointment,
  toUtcIso,
} from "../src/index.js";

const appt = (
  scheduledAt: string,
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED" = "SCHEDULED",
  durationMinutes = 30,
) => ({
  scheduledAt,
  status,
  durationMinutes,
});

describe("selectNextAppointment", () => {
  const now = new Date("2026-12-06T10:00:00.000Z");

  it("iptal/tamamlanan ve bitmiş randevuları atlar, en erken yaklaşanı seçer", () => {
    const items = [
      appt("2026-12-10T09:00:00.000Z"),
      appt("2026-12-07T09:00:00.000Z", "CANCELLED"),
      appt("2026-12-08T09:00:00.000Z"),
      appt("2026-12-05T09:00:00.000Z"),
      appt("2026-12-07T08:00:00.000Z", "COMPLETED"),
    ];
    expect(selectNextAppointment(items, now)?.scheduledAt).toBe("2026-12-08T09:00:00.000Z");
  });

  it("devam eden randevu (bitişi gelmemiş) hâlâ sonraki randevudur", () => {
    expect(selectNextAppointment([appt("2026-12-06T09:45:00.000Z")], now)).not.toBeNull();
    expect(selectNextAppointment([appt("2026-12-06T09:30:00.000Z")], now)).toBeNull();
  });

  it("boş listede null döner", () => {
    expect(selectNextAppointment([], now)).toBeNull();
  });
});

describe("randevu biçimleri", () => {
  it("ofsetli zamanı UTC'ye çevirir", () => {
    expect(toUtcIso("2026-12-08T14:30:00+03:00")).toBe("2026-12-08T11:30:00.000Z");
    expect(() => toUtcIso("yarın")).toThrow();
  });

  it("Türkiye saatiyle tarih ve saat üretir", () => {
    const f = formatAppointmentTr("2026-12-08T11:30:00.000Z");
    expect(f.time).toBe("14:30");
    expect(f.date).toContain("8 Aralık 2026");
  });
});

describe("WhatsApp hatırlatma", () => {
  it("Türkiye numaralarını ülke koduna çevirir", () => {
    expect(normalizePhoneForWhatsApp("0532 123 45 67")).toBe("905321234567");
    expect(normalizePhoneForWhatsApp("532-123-4567")).toBe("905321234567");
    expect(normalizePhoneForWhatsApp("+90 (532) 123 45 67")).toBe("905321234567");
    expect(normalizePhoneForWhatsApp("0049 151 2345 6789")).toBe("4915123456789");
    expect(normalizePhoneForWhatsApp("123")).toBeNull();
    expect(normalizePhoneForWhatsApp(undefined)).toBeNull();
  });

  it("online randevu metnine linki, yüz yüze randevuya adresi ekler", () => {
    const online = buildAppointmentReminderText({
      clientName: "Ali Demir",
      dietitianName: "Dyt. Ayşe",
      scheduledAt: "2026-12-08T11:30:00.000Z",
      type: "ONLINE",
      meetingUrl: "https://meet.example.com/abc",
      location: "Klinik",
    });
    expect(online).toContain("Merhaba Ali,");
    expect(online).toContain("14:30");
    expect(online).toContain("online");
    expect(online).toContain("https://meet.example.com/abc");
    expect(online).not.toContain("Adres");
    expect(online.endsWith("Dyt. Ayşe")).toBe(true);

    const inPerson = buildAppointmentReminderText({
      clientName: "Ali",
      scheduledAt: "2026-12-08T11:30:00.000Z",
      type: "IN_PERSON",
      location: "Bağdat Cad. No:1",
    });
    expect(inPerson).toContain("yüz yüze");
    expect(inPerson).toContain("Adres: Bağdat Cad. No:1");
  });

  it("wa.me bağlantısı üretir; numara yoksa kişi seçtirir", () => {
    expect(buildWhatsAppReminderUrl("05321234567", "Merhaba & selam")).toBe(
      "https://wa.me/905321234567?text=Merhaba%20%26%20selam",
    );
    expect(buildWhatsAppReminderUrl(null, "x")).toBe("https://wa.me/?text=x");
  });
});

describe("randevu şemaları", () => {
  it("süre varsayılanı 30 dakikadır ve yalnızca https link kabul edilir", () => {
    const parsed = CreateAppointmentInputSchema.parse({
      scheduledAt: "2026-12-08T11:30:00.000Z",
      type: "ONLINE",
    });
    expect(parsed.durationMinutes).toBe(30);
    expect(
      CreateAppointmentInputSchema.safeParse({
        scheduledAt: "2026-12-08T11:30:00.000Z",
        type: "ONLINE",
        meetingUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });

  it("boş güncellemeyi reddeder, null ile alan silmeye izin verir", () => {
    expect(UpdateAppointmentInputSchema.safeParse({}).success).toBe(false);
    expect(UpdateAppointmentInputSchema.safeParse({ meetingUrl: null }).success).toBe(true);
  });
});
