/**
 * Rol bazlı oturum ve yönlendirme kuralları (saf fonksiyonlar; Vitest ile test edilir).
 * Mobil uygulama iki rolü destekler: CLIENT → danışan sekmeleri, DIETITIAN → Klinik Modu.
 * PLATFORM_ADMIN mobilde desteklenmez (web yönetim paneli).
 */
export type MobileRole = "CLIENT" | "DIETITIAN";

export interface SessionUser {
  role: MobileRole;
  email: string;
  name: string;
  tenantId: string;
  /** Yalnızca CLIENT; diyetisyende boş metin. */
  clientId: string;
}

/** Cognito ID token claim'lerinden oturum kullanıcısı; desteklenmeyen rol/eksik claim → `null`. */
export function sessionUserFromClaims(c: Record<string, unknown>): SessionUser | null {
  const role = c["custom:role"];
  const tenantId = c["custom:tenantId"];
  if (typeof tenantId !== "string" || !tenantId) return null;
  const base = { email: String(c.email ?? ""), name: String(c.name ?? ""), tenantId };
  if (role === "CLIENT") {
    const clientId = c["custom:clientId"];
    if (typeof clientId !== "string" || !clientId) return null;
    return { role: "CLIENT", clientId, ...base };
  }
  if (role === "DIETITIAN") return { role: "DIETITIAN", clientId: "", ...base };
  return null;
}

/** Klinik Modu kök segmenti (`app/clinic/...`). */
export const CLINIC_SEGMENT = "clinic";

/** Diyetisyenin Klinik Modu dışında da açabileceği ortak ekranlar (ör. KVKK tam metinleri). */
const DIETITIAN_SHARED_SEGMENTS = new Set(["legal"]);

export interface GateInput {
  status: "loading" | "signedOut" | "signedIn";
  role?: MobileRole;
  /** `GET /api/me` yanıtı (henüz yüklenmediyse `undefined`). */
  me?: { kvkkConsentRequired?: boolean; dietaryOnboardingRequired?: boolean } | undefined;
  /** Geçerli rotanın ilk segmenti (`useSegments()[0]`). */
  first: string | undefined;
}

/**
 * Oturum + rol + onboarding durumuna göre gidilmesi gereken yol; mevcut ekran doğruysa `null`.
 * - Giriş yoksa → `/login`
 * - DIETITIAN → her zaman `/clinic` (danışan ekranları ve danışan onboarding'i atlanır)
 * - CLIENT → KVKK → beslenme tercihleri → danışan sekmeleri; Klinik Modu'na giremez
 */
export function gateRedirect({ status, role, me, first }: GateInput): string | null {
  if (status === "loading") return null;
  if (status === "signedOut") return first === "login" ? null : "/login";
  if (role === "DIETITIAN") {
    if (first === CLINIC_SEGMENT || (first && DIETITIAN_SHARED_SEGMENTS.has(first))) return null;
    return "/clinic";
  }
  if (first === CLINIC_SEGMENT) return "/";
  if (!me) return null;
  if (me.kvkkConsentRequired) {
    // Onay ekranından açılan tam metin (/legal) yönlendirmeyle kapatılmaz.
    return first === "kvkk" || first === "legal" ? null : "/kvkk";
  }
  if (me.dietaryOnboardingRequired) return first === "dietary-setup" ? null : "/dietary-setup";
  if (first === "login" || first === "kvkk" || first === "dietary-setup") return "/";
  return null;
}
