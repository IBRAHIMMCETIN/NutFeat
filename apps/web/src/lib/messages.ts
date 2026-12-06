import type { Message } from "@nutfeat/shared";

const timeFmt = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  hour: "2-digit",
  minute: "2-digit",
});
const dayFmt = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  day: "numeric",
  month: "long",
  weekday: "long",
});
const keyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" });

/** Mesaj saati (Türkiye saati), ör. `14:05`. */
export const fmtMessageTime = (iso: string) => timeFmt.format(new Date(iso));

/** Son mesaj zamanı: bugünse saat, değilse `5 Ara`. */
export function fmtThreadTime(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  if (keyFmt.format(d) === keyFmt.format(now)) return timeFmt.format(d);
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "numeric",
    month: "short",
  }).format(d);
}

export interface MessageDayGroup {
  day: string;
  label: string;
  items: Message[];
}

/**
 * API en yeniden eskiye döner; sohbet görünümü için eskiden yeniye çevirip Türkiye saatine göre
 * gün başlıklarıyla gruplar. Aynı kimlikli mesajlar (sayfa sınırı) bir kez gösterilir.
 */
export function groupMessagesByDay(newestFirst: readonly Message[]): MessageDayGroup[] {
  const seen = new Set<string>();
  const ordered = [...newestFirst]
    .filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  const groups: MessageDayGroup[] = [];
  for (const m of ordered) {
    const d = new Date(m.createdAt);
    const day = keyFmt.format(d);
    let group = groups[groups.length - 1];
    if (!group || group.day !== day) {
      group = { day, label: dayFmt.format(d), items: [] };
      groups.push(group);
    }
    group.items.push(m);
  }
  return groups;
}
