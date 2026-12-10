/**
 * Canlı sohbet saf yardımcıları (danışan "Diyetisyenime Yaz" + Klinik Modu ortak):
 * odak/uygulama durumuna bağlı 2 sn yoklama, gelen son sayfanın önbelleğe birleştirilmesi
 * ve gönderilen mesaj için Optimistic UI (geçici baloncuk → sunucu mesajı). Vitest ile test edilir.
 */
import type { Message, MessagesPage } from "@nutfeat/shared";

/** Sohbet ekranı açık ve odaktayken yoklama aralığı. */
export const CHAT_POLL_MS = 2_000;

/** Yoklama yalnızca ekran odaktayken ve uygulama ön plandayken (`AppState === "active"`) çalışır. */
export function chatPollInterval(focused: boolean, appState: string): number | false {
  return focused && appState === "active" ? CHAT_POLL_MS : false;
}

export interface PagesData {
  pages: MessagesPage[];
  pageParams: (string | null)[];
}

/**
 * Yoklamayla gelen en yeni sayfayı (en yeniden eskiye) sonsuz liste önbelleğine birleştirir:
 * yeni mesajlar ilk sayfanın başına eklenir, var olanların okundu (`readAt`) bilgisi güncellenir.
 * Değişiklik yoksa aynı referans döner (gereksiz yeniden çizim olmaz).
 */
export function mergeLatestPage<T extends PagesData>(
  old: T | undefined,
  latest: MessagesPage,
): T | undefined {
  if (!old || old.pages.length === 0) return old;
  const byId = new Map(latest.items.map((m) => [m.id, m]));
  let changed = false;
  const pages = old.pages.map((p) => {
    let pageChanged = false;
    const items = p.items.map((m) => {
      const fresh = byId.get(m.id);
      if (fresh && fresh.readAt !== m.readAt) {
        pageChanged = true;
        return fresh;
      }
      return m;
    });
    if (!pageChanged) return p;
    changed = true;
    return { ...p, items };
  });
  const known = new Set(pages.flatMap((p) => p.items.map((m) => m.id)));
  const incoming = latest.items.filter((m) => !known.has(m.id));
  const first = pages[0]!;
  if (incoming.length > 0 || first.unread !== latest.unread) {
    changed = true;
    const items = [...incoming, ...first.items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    pages[0] = { ...first, items, unread: latest.unread };
  }
  return changed ? { ...old, pages } : old;
}

/** Sunucudan dönen gönderilmiş mesajı (yinelenmeden) ilk sayfanın başına ekler. */
export function insertSentMessage<T extends PagesData>(old: T | undefined, message: Message): T | undefined {
  if (!old || old.pages.length === 0) return old;
  if (old.pages.some((p) => p.items.some((m) => m.id === message.id))) return old;
  const [first, ...rest] = old.pages;
  return { ...old, pages: [{ ...first!, items: [message, ...first!.items] }, ...rest] };
}

/** Henüz sunucu tarafından onaylanmamış (gönderiliyor / gönderilemedi) geçici mesaj. */
export interface PendingMessage {
  tempId: string;
  text: string;
  createdAt: string;
  status: "sending" | "failed";
}

let seq = 0;
export function makePendingMessage(text: string, now: Date = new Date()): PendingMessage {
  seq += 1;
  return { tempId: `temp-${now.getTime()}-${seq}`, text, createdAt: now.toISOString(), status: "sending" };
}

/** Listede çizilen satır: sunucu mesajı veya geçici (optimistic) baloncuk. */
export type ChatRow =
  | { kind: "message"; key: string; message: Message }
  | { kind: "pending"; key: string; pending: PendingMessage };

/**
 * Ters (inverted) liste için satırlar, en yeniden eskiye: geçici baloncuklar en üstte (ekranın altında).
 * Sunucu mesajları id'ye göre tekilleştirilir.
 */
export function buildChatRows(
  pages: readonly MessagesPage[] | undefined,
  pending: readonly PendingMessage[],
): ChatRow[] {
  const seen = new Set<string>();
  const rows: ChatRow[] = [...pending]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((p) => ({ kind: "pending", key: p.tempId, pending: p }));
  for (const m of (pages ?? []).flatMap((p) => p.items)) {
    if (seen.has(m.id)) continue;
    seen.add(m.id);
    rows.push({ kind: "message", key: m.id, message: m });
  }
  return rows;
}

/** Satırın zaman damgası (gün başlığı için). */
export const rowCreatedAt = (row: ChatRow) =>
  row.kind === "message" ? row.message.createdAt : row.pending.createdAt;

/** En yeni sunucu mesajının kimliği: değiştiğinde liste en alta kaydırılır. */
export function newestMessageId(pages: readonly MessagesPage[] | undefined): string | null {
  return pages?.[0]?.items[0]?.id ?? null;
}
