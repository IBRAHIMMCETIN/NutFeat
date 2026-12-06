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

/** Cihaz saatine göre bugünün başlangıcı (00:00) ve şimdi. */
export function todayRange(now: Date = new Date()): { start: Date; end: Date } {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return { start, end: now };
}
