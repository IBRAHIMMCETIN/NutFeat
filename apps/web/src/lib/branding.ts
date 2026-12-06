import { useDisplayName, useMe } from "./me";
import type { PdfBranding } from "./pdf";

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** PDF başlığı ve WhatsApp imzası için diyetisyen adı/unvanı/klinik adı (`GET /api/me`). */
export function useBranding(): PdfBranding {
  const me = useMe();
  const displayName = useDisplayName();
  const p = (me.data?.profile ?? {}) as Record<string, unknown>;
  return {
    dietitianName: displayName || "Diyetisyen",
    dietitianTitle: str(p.title),
    clinicName: str(p.clinicName),
  };
}
