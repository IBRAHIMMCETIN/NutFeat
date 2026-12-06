import { describe, expect, it } from "vitest";
import { fromLocalInput, toLocalInput, whatsAppLink } from "./appointments";

describe("randevu yardımcıları (web)", () => {
  it("datetime-local değeri ile ISO arasında gidip gelir", () => {
    const iso = fromLocalInput("2026-12-08T14:30");
    expect(toLocalInput(iso)).toBe("2026-12-08T14:30");
  });

  it("WhatsApp linki telefon ve imzalı Türkçe metin içerir", () => {
    const url = whatsAppLink(
      { scheduledAt: "2026-12-08T11:30:00.000Z", type: "ONLINE", meetingUrl: "https://meet.example.com/x" },
      { name: "Ali Demir", phone: "0532 123 45 67" },
      { dietitianName: "Dyt. Ayşe", clinicName: "Denge Klinik" },
    );
    expect(url.startsWith("https://wa.me/905321234567?text=")).toBe(true);
    const text = decodeURIComponent(url.split("?text=")[1]!);
    expect(text).toContain("Merhaba Ali,");
    expect(text).toContain("https://meet.example.com/x");
    expect(text).toContain("Dyt. Ayşe · Denge Klinik");
  });
});
