import { isValidIsoDate } from "@nutfeat/shared";

/** `YYYY-MM-DD` → `GG.AA.YYYY` */
export const isoToTr = (iso?: string | null) => (iso ? iso.split("-").reverse().join(".") : "");

/** `GG.AA.YYYY` (veya `G.A.YYYY`, `/` ya da `-` ayraçlı) → `YYYY-MM-DD`; geçersizse `null`. */
export function trToIso(text: string): string | null {
  const m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(text.trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
  return isValidIsoDate(iso) ? iso : null;
}
