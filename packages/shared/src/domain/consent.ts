import { z } from "zod";

/**
 * KVKK rıza türleri (ayrıştırılmış onay defteri / consent ledger).
 * - KVKK_GENERAL: Aydınlatma Metni + Kullanım Koşulları.
 * - HEALTH_DATA_EXPLICIT: özel nitelikli sağlık verilerinin işlenmesi ve bulutta barındırılması (açık rıza).
 * - PROGRESS_PHOTOS_EXPLICIT: gelişim (vücut) fotoğrafları için ayrı, granüler açık rıza.
 * - DIETITIAN_PHOTO_CONFIDENTIALITY: diyetisyenin "KVKK & Danışan Mahremiyeti Taahhütnamesi".
 */
export const CONSENT_TYPES = [
  "KVKK_GENERAL",
  "HEALTH_DATA_EXPLICIT",
  "PROGRESS_PHOTOS_EXPLICIT",
  "DIETITIAN_PHOTO_CONFIDENTIALITY",
] as const;
export const ConsentTypeSchema = z.enum(CONSENT_TYPES);
export type ConsentType = z.infer<typeof ConsentTypeSchema>;

/** Danışanın kendisinin verebileceği / geri çekebileceği rızalar. */
export const CLIENT_CONSENT_TYPES = [
  "KVKK_GENERAL",
  "HEALTH_DATA_EXPLICIT",
  "PROGRESS_PHOTOS_EXPLICIT",
] as const;
export const ClientConsentTypeSchema = z.enum(CLIENT_CONSENT_TYPES);
export type ClientConsentType = z.infer<typeof ClientConsentTypeSchema>;

export const CONSENT_STATUSES = ["GRANTED", "WITHDRAWN"] as const;
export const ConsentStatusSchema = z.enum(CONSENT_STATUSES);
export type ConsentStatus = z.infer<typeof ConsentStatusSchema>;

/** Yürürlükteki onay metni sürümü (metin değiştiğinde artırılır; eski onaylar yeniden istenir). */
export const CONSENT_POLICY_VERSION = "v1.0";

/** Gelişim fotoğrafı modülü için alt yaş sınırı (18 yaş altı otomatik kilit). */
export const PROGRESS_PHOTO_MIN_AGE = 18;

export const CONSENT_LABELS_TR: Record<ConsentType, string> = {
  KVKK_GENERAL: "Aydınlatma Metni ve Kullanım Koşulları",
  HEALTH_DATA_EXPLICIT: "Özel Nitelikli Sağlık Verilerinin İşlenmesi ve Bulutta Barındırılması",
  PROGRESS_PHOTOS_EXPLICIT: "Gelişim Fotoğrafları Açık Rızası",
  DIETITIAN_PHOTO_CONFIDENTIALITY: "KVKK & Danışan Mahremiyeti Taahhütnamesi",
};
