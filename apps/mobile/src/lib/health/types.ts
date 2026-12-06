/** Cihaz sağlık uygulaması (Apple Health / Health Connect) soyutlaması. */
export type HealthUnavailableReason =
  /** Expo Go / web: yerel modül yok; ancak EAS (geliştirme veya mağaza) derlemesinde çalışır. */
  | "NATIVE_MODULE_MISSING"
  /** Cihazda Health Connect yüklü değil / güncellenmeli ya da HealthKit desteklenmiyor. */
  | "NOT_INSTALLED"
  | "UNSUPPORTED_PLATFORM";

export type HealthAvailability = { ok: true } | { ok: false; reason: HealthUnavailableReason };

export interface HealthProvider {
  /** Kullanıcıya gösterilen ad: `Apple Health` / `Health Connect`. */
  readonly name: string;
  availability(): Promise<HealthAvailability>;
  /** Adım okuma izni ister; izin verildiyse `true`. */
  requestPermission(): Promise<boolean>;
  /** Bugün (cihaz saatiyle 00:00'dan şimdiye) atılan toplam adım; okunamazsa `null`. */
  readTodaySteps(): Promise<number | null>;
}

export const UNAVAILABLE_MESSAGES_TR: Record<HealthUnavailableReason, string> = {
  NATIVE_MODULE_MISSING:
    "Sağlık uygulaması bağlantısı Expo Go'da çalışmaz; uygulamanın mağaza/EAS sürümünde etkinleşir. Adımlarınızı manuel girmeye devam edebilirsiniz.",
  NOT_INSTALLED:
    "Cihazınızda sağlık uygulaması bulunamadı. Android'de Google Play'den Health Connect'i yükleyip tekrar deneyin.",
  UNSUPPORTED_PLATFORM: "Bu cihazda sağlık uygulaması bağlantısı desteklenmiyor.",
};
