import { useQuery } from "@tanstack/react-query";
import { useApi, useAuth } from "./auth";
import type { PdfBranding } from "./pdf";

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** PDF başlığı ve WhatsApp imzası için diyetisyen adı/unvanı/klinik adı (`GET /api/me`). */
export function useBranding(): PdfBranding {
  const api = useApi();
  const { state } = useAuth();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.me(), staleTime: 5 * 60_000 });
  const p = (me.data?.profile ?? {}) as Record<string, unknown>;
  return {
    dietitianName: str(p.name) ?? (state.status === "signedIn" ? state.user.name : "Diyetisyen"),
    dietitianTitle: str(p.title),
    clinicName: str(p.clinicName),
  };
}
