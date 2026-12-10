import type { Message, MessagesPage } from "@nutfeat/shared";
import { describe, expect, it } from "vitest";
import {
  CHAT_POLL_MS,
  buildChatRows,
  chatPollInterval,
  insertSentMessage,
  makePendingMessage,
  mergeLatestPage,
  newestMessageId,
  type PagesData,
} from "./chat-live";

const msg = (
  id: string,
  minute: number,
  senderRole: "CLIENT" | "DIETITIAN" = "CLIENT",
  readAt?: string,
): Message => ({
  id,
  tenantId: "t1",
  clientId: "c1",
  dietitianId: "d1",
  senderRole,
  text: `mesaj ${id}`,
  createdAt: `2026-12-10T09:${String(minute).padStart(2, "0")}:00.000Z`,
  ...(readAt ? { readAt } : {}),
});
const page = (items: Message[], unread = 0, nextCursor: string | null = null): MessagesPage => ({
  items,
  unread,
  nextCursor,
});
const data = (...pages: MessagesPage[]): PagesData => ({
  pages,
  pageParams: pages.map((_, i) => (i ? `p${i}` : null)),
});

describe("chatPollInterval", () => {
  it("ekran odakta ve uygulama aktifken 2 sn'de bir yoklar", () => {
    expect(CHAT_POLL_MS).toBe(2000);
    expect(chatPollInterval(true, "active")).toBe(2000);
  });
  it("sohbetten çıkılınca veya uygulama arka plandayken yoklama durur", () => {
    expect(chatPollInterval(false, "active")).toBe(false);
    expect(chatPollInterval(true, "background")).toBe(false);
    expect(chatPollInterval(true, "inactive")).toBe(false);
  });
});

describe("mergeLatestPage (sohbet açıkken canlı mesaj)", () => {
  it("karşı taraftan gelen yeni mesaj ilk sayfanın başına anında eklenir", () => {
    const old = data(page([msg("b", 2), msg("a", 1)]));
    const next = mergeLatestPage(old, page([msg("c", 3, "DIETITIAN"), msg("b", 2), msg("a", 1)], 1));
    expect(next!.pages[0]!.items.map((m) => m.id)).toEqual(["c", "b", "a"]);
    expect(next!.pages[0]!.unread).toBe(1);
  });
  it("değişiklik yoksa aynı referansı döndürür", () => {
    const old = data(page([msg("b", 2), msg("a", 1)]));
    expect(mergeLatestPage(old, page([msg("b", 2), msg("a", 1)]))).toBe(old);
  });
  it("okundu bilgisini eski sayfalarda da günceller, geçmiş sayfaları korur", () => {
    const old = data(page([msg("c", 3)]), page([msg("b", 2), msg("a", 1)]));
    const next = mergeLatestPage(
      old,
      page([
        msg("c", 3, "CLIENT", "2026-12-10T09:05:00.000Z"),
        msg("b", 2, "CLIENT", "2026-12-10T09:05:00.000Z"),
      ]),
    );
    expect(next!.pages).toHaveLength(2);
    expect(next!.pages[0]!.items[0]!.readAt).toBeDefined();
    expect(next!.pages[1]!.items[0]!.readAt).toBeDefined();
    expect(next!.pages[1]!.items[1]!.readAt).toBeUndefined();
  });
  it("önbellek yoksa dokunmaz", () => {
    expect(mergeLatestPage(undefined, page([msg("a", 1)]))).toBeUndefined();
  });
});

describe("Optimistic UI", () => {
  it("gönderilen mesaj anında geçici baloncuk olarak en altta görünür", () => {
    const p = makePendingMessage("Merhaba", new Date("2026-12-10T09:10:00.000Z"));
    const rows = buildChatRows([page([msg("b", 2), msg("a", 1)])], [p]);
    expect(rows[0]).toMatchObject({ kind: "pending", pending: { text: "Merhaba", status: "sending" } });
    expect(rows.slice(1).map((r) => r.key)).toEqual(["b", "a"]);
  });
  it("sunucu yanıtı gelince gerçek mesaj yinelenmeden eklenir", () => {
    const old = data(page([msg("a", 1)]));
    const sent = msg("s", 4, "DIETITIAN");
    const once = insertSentMessage(old, sent);
    expect(once!.pages[0]!.items.map((m) => m.id)).toEqual(["s", "a"]);
    // Yoklama aynı mesajı getirse de tek kez görünür.
    expect(insertSentMessage(once, sent)).toBe(once);
    expect(mergeLatestPage(once, page([sent, msg("a", 1)]))).toBe(once);
  });
  it("geçici kimlikler benzersizdir ve satırlar tekilleştirilir", () => {
    const a = makePendingMessage("x");
    const b = makePendingMessage("x");
    expect(a.tempId).not.toBe(b.tempId);
    const rows = buildChatRows([page([msg("a", 1)]), page([msg("a", 1)])], []);
    expect(rows).toHaveLength(1);
  });
  it("en yeni mesaj kimliği değişince liste en alta kaydırılır", () => {
    expect(newestMessageId([page([msg("c", 3), msg("b", 2)])])).toBe("c");
    expect(newestMessageId(undefined)).toBeNull();
  });
});
