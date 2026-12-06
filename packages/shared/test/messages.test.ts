import { describe, expect, it } from "vitest";
import {
  MESSAGE_MAX_LENGTH,
  MessageSchema,
  SendMessageInputSchema,
  keys,
  messagePreview,
  messageReadAt,
  threadFieldsFor,
} from "../src/index.js";

describe("mesaj şemaları", () => {
  it("gönderilen metni kırpar; boş ve sınır üstü metni reddeder", () => {
    expect(SendMessageInputSchema.parse({ text: "  merhaba  " })).toEqual({ text: "merhaba" });
    expect(SendMessageInputSchema.safeParse({ text: " \n " }).success).toBe(false);
    expect(SendMessageInputSchema.safeParse({ text: "a".repeat(MESSAGE_MAX_LENGTH) }).success).toBe(true);
    expect(SendMessageInputSchema.safeParse({ text: "a".repeat(MESSAGE_MAX_LENGTH + 1) }).success).toBe(
      false,
    );
  });

  it("Message yalnızca DIETITIAN/CLIENT gönderen rolünü kabul eder", () => {
    const base = {
      id: "m1",
      tenantId: "t1",
      clientId: "c1",
      dietitianId: "sub-1",
      senderRole: "CLIENT",
      text: "selam",
      createdAt: "2026-12-06T08:00:00.000Z",
    };
    expect(MessageSchema.safeParse(base).success).toBe(true);
    expect(MessageSchema.safeParse({ ...base, senderRole: "PLATFORM_ADMIN" }).success).toBe(false);
  });

  it("anahtarlar zaman sıralıdır ve konuşma özeti mesaj önekiyle çakışmaz", () => {
    expect(keys.messageSk("2026-12-06T08:00:00.000Z", "m1")).toBe("MSG#2026-12-06T08:00:00.000Z#m1");
    expect(keys.messageThreadSk().startsWith("MSG#")).toBe(false);
  });
});

describe("okunma türetme", () => {
  const msg = (senderRole: "DIETITIAN" | "CLIENT", createdAt: string) => ({ senderRole, createdAt });

  it("alıcının işaretçisi mesajdan sonraysa readAt döner, önceyse dönmez", () => {
    const thread = { dietitianReadAt: "2026-12-06T09:00:00.000Z" };
    expect(messageReadAt(msg("CLIENT", "2026-12-06T08:59:00.000Z"), thread)).toBe("2026-12-06T09:00:00.000Z");
    expect(messageReadAt(msg("CLIENT", "2026-12-06T09:01:00.000Z"), thread)).toBeUndefined();
    // Diyetisyenin kendi mesajı danışanın işaretçisine bakar.
    expect(messageReadAt(msg("DIETITIAN", "2026-12-06T08:00:00.000Z"), thread)).toBeUndefined();
    expect(messageReadAt(msg("CLIENT", "2026-12-06T08:00:00.000Z"), null)).toBeUndefined();
  });

  it("rol bazlı alan adları", () => {
    expect(threadFieldsFor("DIETITIAN")).toEqual({ unread: "unreadByDietitian", readAt: "dietitianReadAt" });
    expect(threadFieldsFor("CLIENT")).toEqual({ unread: "unreadByClient", readAt: "clientReadAt" });
  });

  it("önizleme boşlukları sadeleştirir ve uzun metni kısaltır", () => {
    expect(messagePreview("  a \n\n b  ")).toBe("a b");
    expect(messagePreview("abcdefghij", 5)).toBe("abcd…");
  });
});
