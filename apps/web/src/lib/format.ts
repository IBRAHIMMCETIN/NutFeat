const nf0 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

export const fmtInt = (n: number) => nf0.format(n);
export const fmt1 = (n: number) => nf1.format(n);
export const fmtPct = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : `%${nf0.format(n)}`;
export const fmtLiters = (ml: number) => `${nf1.format(ml / 1000)} L`;

export function fmtSleep(hours: number | null | undefined): string {
  if (hours === null || hours === undefined) return "—";
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m ? `${h} sa ${m} dk` : `${h} sa`;
}

export function fmtDateLong(iso: string): string {
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long" }).format(
    new Date(`${iso}T12:00:00`),
  );
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toLocaleUpperCase("tr-TR"))
    .join("");

/** Uyum yüzdesine göre durum tonu (Soft & Luxury durum renkleri). */
export function adherenceTone(pct: number | null | undefined): "success" | "warning" | "danger" | "muted" {
  if (pct === null || pct === undefined) return "muted";
  if (pct >= 80) return "success";
  if (pct >= 60) return "warning";
  return "danger";
}
