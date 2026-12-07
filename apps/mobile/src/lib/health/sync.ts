/** API'nin kabul ettiği azami günlük adım. */
export const MAX_DAILY_STEPS = 100_000;

/**
 * Cihazdan okunan adım ile günlük kayıttaki değeri birleştirir: büyük olan korunur.
 * Yalnızca cihaz değeri kayıttakinden büyükse gönderilecek yeni toplamı döner, aksi halde `null`
 * (manuel girilen daha yüksek değer asla ezilmez).
 */
export function stepsToSync(
  recorded: number | null | undefined,
  device: number | null | undefined,
): number | null {
  if (device === null || device === undefined || !Number.isFinite(device) || device <= 0) return null;
  const next = Math.min(MAX_DAILY_STEPS, Math.round(device));
  return next > (recorded ?? 0) ? next : null;
}

/** Uyku kaydının kaynağı (API `SleepSource` ile aynı). */
export type SleepSource = "MANUAL" | "HEALTH_SYNC";

/**
 * Cihazdan okunan uyku süresini günlük kayıtla birleştirir. Gönderilecek süreyi (0,1 sa hassasiyet)
 * veya `null` döner:
 * - danışanın elle girdiği (`MANUAL`) uyku asla ezilmez,
 * - kayıt yoksa ya da önceki değer de senkronla geldiyse ve cihaz değeri değiştiyse gönderilir.
 */
export function sleepToSync(
  recorded: { durationHours: number; source?: SleepSource } | null | undefined,
  deviceHours: number | null | undefined,
): number | null {
  if (
    deviceHours === null ||
    deviceHours === undefined ||
    !Number.isFinite(deviceHours) ||
    deviceHours <= 0
  ) {
    return null;
  }
  const next = Math.min(24, Math.round(deviceHours * 10) / 10);
  if (!recorded) return next;
  // Kaynağı bilinmeyen eski kayıtlar da elle girilmiş sayılır.
  if (recorded.source !== "HEALTH_SYNC") return null;
  return Math.abs(next - recorded.durationHours) >= 0.05 ? next : null;
}

/** Bir önceki gece için okunacak aralık: dün 18:00 – bugün 14:00 (şimdiden ileri gitmez). */
export function lastNightRange(now: Date = new Date()): { start: Date; end: Date } {
  const start = new Date(now);
  start.setDate(start.getDate() - 1);
  start.setHours(18, 0, 0, 0);
  const noon = new Date(now);
  noon.setHours(14, 0, 0, 0);
  return { start, end: noon < now ? noon : now };
}

/**
 * Uyku aralıklarının toplam süresi (saat): çakışan/üst üste binen aralıklar (ör. iPhone + Apple Watch
 * kayıtları) birleştirilir ve yalnızca `[start, end]` penceresi içinde kalan kısım sayılır.
 */
export function mergedSleepHours(
  intervals: readonly { start: Date | string; end: Date | string }[],
  window?: { start: Date; end: Date },
): number {
  const ranges = intervals
    .map((i) => {
      let s = new Date(i.start).getTime();
      let e = new Date(i.end).getTime();
      if (window) {
        s = Math.max(s, window.start.getTime());
        e = Math.min(e, window.end.getTime());
      }
      return [s, e] as const;
    })
    .filter(([s, e]) => Number.isFinite(s) && Number.isFinite(e) && e > s)
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let curStart = -Infinity;
  let curEnd = -Infinity;
  for (const [s, e] of ranges) {
    if (s > curEnd) {
      if (curEnd > curStart) total += curEnd - curStart;
      curStart = s;
      curEnd = e;
    } else if (e > curEnd) {
      curEnd = e;
    }
  }
  if (curEnd > curStart) total += curEnd - curStart;
  return total / 3_600_000;
}

/** Cihaz saatine göre bugünün başlangıcı (00:00) ve şimdi. */
export function todayRange(now: Date = new Date()): { start: Date; end: Date } {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return { start, end: now };
}
