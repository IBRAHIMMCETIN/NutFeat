/** Platform genelinde paylaşılan sabitler (KVKK, medya ve varsayılan hedefler). */

export const DEFAULT_WATER_TARGET_ML = 2500;

/** Diyetisyen özel hedef girmediğinde kullanılan günlük adım hedefi. */
export const DEFAULT_STEPS_TARGET = 8000;

/** Diyetisyen özel uyku hedefi girmediğinde kullanılan günlük uyku hedefi (saat). */
export const DEFAULT_SLEEP_TARGET_HOURS = 7.5;

/** Uyum skoru ağırlıkları: %40 öğün tamamlama + %60 kalori & makro yakınlığı. */
export const ADHERENCE_WEIGHTS = {
  mealCompletion: 0.4,
  macroProximity: 0.6,
} as const;

/** S3 Presigned URL süreleri (saniye). */
export const PRESIGN_TTL_SECONDS = {
  upload: 60,
  mealPhotoGet: 15 * 60,
  /** Gelişim fotoğrafı görüntüleme: yalnızca danışan veya atanmış diyetisyen için 10 dk. */
  progressPhotoGet: 10 * 60,
  /** Gelişim fotoğrafı yüklemesi 5 dk geçerli PUT (kamera/sıkıştırma süresi payı). */
  progressPhotoUpload: 5 * 60,
  labResultGet: 5 * 60,
  avatarGet: 15 * 60,
  /** Klinik/marka logosu (sağlık verisi değil): PDF üretimi sırasında indirilebilsin diye 60 dk. */
  clinicLogoGet: 60 * 60,
} as const;

export const ALLOWED_UPLOAD_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "image/svg+xml",
] as const;
export type AllowedUploadMimeType = (typeof ALLOWED_UPLOAD_MIME_TYPES)[number];

const MB = 1024 * 1024;

/** Yükleme türüne göre maksimum dosya boyutu (byte). */
export const MAX_UPLOAD_BYTES = {
  MEAL_PHOTO: 10 * MB,
  PROGRESS_PHOTO: 10 * MB,
  LAB_RESULT: 15 * MB,
  AVATAR: 5 * MB,
  CLINIC_LOGO: 2 * MB,
} as const;

/** Yükleme türüne göre izin verilen MIME tipleri. */
export const UPLOAD_MIME_TYPES_BY_KIND = {
  MEAL_PHOTO: ["image/jpeg", "image/png", "image/webp"],
  PROGRESS_PHOTO: ["image/jpeg", "image/png", "image/webp"],
  LAB_RESULT: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
  AVATAR: ["image/jpeg", "image/png", "image/webp"],
  /** Diyetisyen klinik/marka logosu: şeffaf PNG/WebP ve vektörel SVG desteklenir. */
  CLINIC_LOGO: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
} as const satisfies Record<keyof typeof MAX_UPLOAD_BYTES, readonly AllowedUploadMimeType[]>;
