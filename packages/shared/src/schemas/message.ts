import { z } from "zod";
import { IdSchema, IsoDateTimeSchema } from "./common.js";

/** Mesajı gönderen taraf (rol daima JWT'den belirlenir, gövdeden alınmaz). */
export const MESSAGE_SENDER_ROLES = ["DIETITIAN", "CLIENT"] as const;
export const MessageSenderRoleSchema = z.enum(MESSAGE_SENDER_ROLES);
export type MessageSenderRole = z.infer<typeof MessageSenderRoleSchema>;

export const MESSAGE_MAX_LENGTH = 2000;
/** Diyetisyen ↔ danışan mesajlaşmasında hızlı emoji seçicide gösterilen sık kullanılan set (web + mobil). */
export const MESSAGE_QUICK_EMOJIS = [
  "😊",
  "👋",
  "👏",
  "💪",
  "🌟",
  "❤️",
  "🙏",
  "👍",
  "🥗",
  "🍎",
  "🥑",
  "💧",
  "🏃‍♀️",
  "⚖️",
  "🍵",
  "🍋",
] as const;

/**
 * Metindeki seçimin yerine (veya imlecin olduğu yere) emoji ekler. Azami uzunluğu aşacaksa metin
 * değişmez; böylece emoji yarıdan bölünmüş (geçersiz vekil çift) olarak kaydedilmez.
 */
export function insertEmoji(
  text: string,
  selection: { start: number; end: number } | null | undefined,
  emoji: string,
  maxLength: number = MESSAGE_MAX_LENGTH,
): { text: string; caret: number } {
  const start = Math.min(Math.max(selection?.start ?? text.length, 0), text.length);
  const end = Math.min(Math.max(selection?.end ?? start, start), text.length);
  const next = text.slice(0, start) + emoji + text.slice(end);
  if (next.length > maxLength) return { text, caret: end };
  return { text: next, caret: start + emoji.length };
}

/** Konuşma listesinde gösterilen son mesaj önizlemesinin azami uzunluğu. */
export const MESSAGE_PREVIEW_LENGTH = 120;

/** `POST /api/clients/:clientId/messages` */
export const SendMessageInputSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, { message: "Mesaj boş olamaz" })
    .max(MESSAGE_MAX_LENGTH, { message: `Mesaj en fazla ${MESSAGE_MAX_LENGTH} karakter olabilir` }),
});
export type SendMessageInput = z.infer<typeof SendMessageInputSchema>;

/** `GET /api/clients/:clientId/messages` — en yeniden eskiye sayfalı. */
export const ListMessagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: z.string().max(1024).optional(),
});
export type ListMessagesQuery = z.infer<typeof ListMessagesQuerySchema>;

/** Diyetisyen ile bağlı danışanı arasındaki 1-1 mesaj. */
export const MessageSchema = z.object({
  id: IdSchema,
  tenantId: IdSchema,
  clientId: IdSchema,
  /** Konuşmadaki diyetisyenin Cognito `sub` değeri. */
  dietitianId: z.string().min(1),
  senderRole: MessageSenderRoleSchema,
  text: z.string().min(1).max(MESSAGE_MAX_LENGTH),
  createdAt: IsoDateTimeSchema,
  /** Karşı tarafın mesajı okuduğu an; okunmadıysa yok. */
  readAt: IsoDateTimeSchema.optional(),
});
export type Message = z.infer<typeof MessageSchema>;

/**
 * Konuşma özeti (danışan başına tek kayıt): son mesaj, iki taraf için okunmamış sayaçları ve
 * okunma işaretçileri. Mesajların `readAt` değeri bu işaretçiden türetilir; böylece "okundu"
 * işaretlemesi tek bir yazımdır.
 */
export const MessageThreadSchema = z.object({
  tenantId: IdSchema,
  clientId: IdSchema,
  dietitianId: z.string().min(1),
  lastMessageAt: IsoDateTimeSchema,
  lastMessageText: z.string(),
  lastSenderRole: MessageSenderRoleSchema,
  unreadByDietitian: z.number().int().min(0),
  unreadByClient: z.number().int().min(0),
  dietitianReadAt: IsoDateTimeSchema.optional(),
  clientReadAt: IsoDateTimeSchema.optional(),
});
export type MessageThread = z.infer<typeof MessageThreadSchema>;

/** Okuyan tarafa ait okunmamış sayaç ve okunma işaretçisi alan adları. */
export function threadFieldsFor(reader: MessageSenderRole) {
  return reader === "DIETITIAN"
    ? ({ unread: "unreadByDietitian", readAt: "dietitianReadAt" } as const)
    : ({ unread: "unreadByClient", readAt: "clientReadAt" } as const);
}

/**
 * Mesajın `readAt` değeri: mesajı **alan** tarafın okunma işaretçisi mesajın gönderim anından
 * sonra (veya aynı anda) ise o işaretçi, değilse tanımsız.
 */
export function messageReadAt(
  message: Pick<Message, "senderRole" | "createdAt">,
  thread: Pick<MessageThread, "dietitianReadAt" | "clientReadAt"> | null,
): string | undefined {
  if (!thread) return undefined;
  const reader: MessageSenderRole = message.senderRole === "DIETITIAN" ? "CLIENT" : "DIETITIAN";
  const mark = thread[threadFieldsFor(reader).readAt];
  return mark && mark >= message.createdAt ? mark : undefined;
}

/** Metni görsel karakterlere (grapheme) böler; birleşik emojiler (👩‍⚕️, 🏃‍♀️, bayraklar) bölünmez. */
function graphemes(text: string): string[] {
  const Seg = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  if (Seg) return Array.from(new Seg("tr", { granularity: "grapheme" }).segment(text), (s) => s.segment);
  return Array.from(text); // en azından vekil çiftler (surrogate pair) bölünmez
}

/**
 * Tek satırlık önizleme: boşluklar sadeleşir, uzunsa `…` ile kısaltılır. Kesme grapheme sınırında
 * yapılır; emoji yarıdan bölünüp `�` (geçersiz UTF-16) olarak kaydedilmez.
 */
export function messagePreview(text: string, max: number = MESSAGE_PREVIEW_LENGTH): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const out: string[] = [];
  let len = 0;
  for (const g of graphemes(flat)) {
    if (len + g.length > max - 1) break;
    out.push(g);
    len += g.length;
  }
  return `${out.join("").trimEnd()}…`;
}

/** `GET /api/clients/:clientId/messages` yanıtı. */
export interface MessagesPage {
  /** En yeniden eskiye. */
  items: Message[];
  nextCursor: string | null;
  /** İsteği yapan tarafın okunmamış mesaj sayısı. */
  unread: number;
}

/** `GET /api/messages/threads` — diyetisyenin konuşma kutusu satırı. */
export type MessageThreadSummary = MessageThread & { clientName: string };
