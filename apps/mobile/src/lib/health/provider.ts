import type { HealthProvider } from "./types";

/**
 * Varsayılan (web) sağlayıcı: sağlık uygulaması yok. iOS/Android'de Metro
 * `provider.ios.ts` / `provider.android.ts` dosyalarını seçer.
 */
export const healthProvider: HealthProvider = {
  name: "Sağlık uygulaması",
  availability: async () => ({ ok: false, reason: "UNSUPPORTED_PLATFORM" }),
  requestPermission: async () => false,
  readTodaySteps: async () => null,
  readLastNightSleepHours: async () => null,
};
