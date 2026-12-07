import { PROGRESS_PHOTO_MIN_AGE, type ConsentType } from "../domain/consent.js";
import type { ConsentState } from "../schemas/consent.js";
import { ageFromBirthDate } from "./clinical.js";

/** Rıza bu türde verilmiş ve geri çekilmemiş mi? `policyVersion` verilirse sürüm de eşleşmeli. */
export function hasActiveConsent(
  state: ConsentState | null | undefined,
  type: ConsentType,
  policyVersion?: string,
): boolean {
  const entry = state?.[type];
  if (!entry || entry.status !== "GRANTED") return false;
  return policyVersion === undefined || entry.policyVersion === policyVersion;
}

interface ConsentProfileLike {
  consents?: ConsentState | null;
  kvkkAcceptedAt?: string | null;
  kvkkExplicitConsentVersion?: string | null;
}

/**
 * Özel nitelikli sağlık verisi açık rızası var mı? (yazma uçlarının ön koşulu)
 * Onay defterinden önceki eski kayıtlar (`kvkkAcceptedAt` + açık rıza sürümü) geriye dönük kabul edilir.
 */
export function hasHealthDataConsent(profile: ConsentProfileLike | null | undefined): boolean {
  if (!profile) return false;
  const entry = profile.consents?.HEALTH_DATA_EXPLICIT;
  if (entry) return entry.status === "GRANTED";
  return !!profile.kvkkAcceptedAt && !!profile.kvkkExplicitConsentVersion;
}

/**
 * Danışan onay defterine işlenmiş genel + sağlık verisi onayını vermiş mi? (ilk kurulum kapısı)
 * Defterden önceki eski onaylar bir kez yeniden istenir; sürüm her kayıtta ayrıca saklanır.
 */
export function isOnboardingConsentComplete(profile: ConsentProfileLike | null | undefined): boolean {
  return (
    hasActiveConsent(profile?.consents, "KVKK_GENERAL") &&
    hasActiveConsent(profile?.consents, "HEALTH_DATA_EXPLICIT")
  );
}

export type ProgressPhotoEligibility =
  | { allowed: true; age: number }
  | { allowed: false; reason: "BIRTH_DATE_REQUIRED" | "UNDER_AGE"; age: number | null };

/** 18 yaş altı koruması: doğum tarihi yoksa veya yaş < 18 ise gelişim fotoğrafı modülü kilitlenir. */
export function progressPhotoEligibility(
  birthDate: string | null | undefined,
  today: string,
): ProgressPhotoEligibility {
  if (!birthDate) return { allowed: false, reason: "BIRTH_DATE_REQUIRED", age: null };
  const age = ageFromBirthDate(birthDate, today);
  if (age < PROGRESS_PHOTO_MIN_AGE) return { allowed: false, reason: "UNDER_AGE", age };
  return { allowed: true, age };
}

/** Diyetisyen "KVKK & Danışan Mahremiyeti Taahhütnamesi" maddeleri (web paneli + mobil Klinik Modu). */
export const DIETITIAN_PHOTO_PLEDGE_POINTS = [
  "Danışan fotoğraflarını yalnızca klinik takip ve beslenme danışmanlığı amacıyla görüntüleyeceğim.",
  "Fotoğrafların ekran görüntüsünü almayacağım, cihazıma kaydetmeyeceğim, kopyalamayacağım.",
  "Danışanın yazılı izni olmadan hiçbir mecrada, sosyal medyada veya sunumda paylaşmayacağım.",
  "Aksi davranışın KVKK ve TCK m.135–136 kapsamında hukuki ve cezai sorumluluk doğurabileceğini biliyorum.",
] as const;

/** Taahhütname onay kutusu metni. */
export const DIETITIAN_PHOTO_PLEDGE_ACK =
  "Yukarıdaki taahhütleri okudum; danışan fotoğraflarını yalnızca klinik takip amacıyla görüntüleyeceğimi, ekran görüntüsü almayacağımı ve izinsiz paylaşmayacağımı kabul ediyorum.";

/** "7 Aralık 2026" (takvim tarihi; saat dilimi kaymasız). */
export function photoDateLabelTr(iso: string): string {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));
}

/** Gelişim fotoğrafı üstü dinamik filigran: danışan adı · fotoğraf tarihi · görüntüleyen diyetisyen. */
export function progressPhotoWatermark(input: {
  clientName: string;
  date: string;
  dietitianName: string;
}): string {
  const parts = [
    input.clientName.trim(),
    photoDateLabelTr(input.date),
    input.dietitianName.trim() || "Diyetisyen",
  ];
  return `${parts.filter(Boolean).join(" · ")} · NutFeat Gizli`;
}
