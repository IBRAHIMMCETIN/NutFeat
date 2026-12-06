import type { AppleHealthKit, HealthKitPermissions } from "react-native-health";
import { isExpoGo } from "./env";
import { todayRange } from "./sync";
import type { HealthProvider } from "./types";

/**
 * Apple Health (HealthKit). Yerel modül Expo Go'da yoktur; modül dinamik yüklenir ve
 * yoksa/hatalıysa `null` döner, uygulama çökmez (manuel adım girişi çalışmaya devam eder).
 */
let cached: Promise<AppleHealthKit | null> | null = null;
function loadHealthKit(): Promise<AppleHealthKit | null> {
  if (isExpoGo()) return Promise.resolve(null);
  cached ??= import("react-native-health")
    .then((mod) => {
      const hk = ((mod as { default?: AppleHealthKit }).default ?? mod) as AppleHealthKit;
      return typeof hk?.initHealthKit === "function" ? hk : null;
    })
    .catch(() => null);
  return cached;
}

const PERMISSIONS: HealthKitPermissions = {
  // "StepCount" = AppleHealthKit.Constants.Permissions.StepCount (sabitlere modül yüklenmeden erişilmez).
  permissions: {
    read: ["StepCount"] as unknown as HealthKitPermissions["permissions"]["read"],
    write: [],
  },
};

export const healthProvider: HealthProvider = {
  name: "Apple Health",

  async availability() {
    const hk = await loadHealthKit();
    if (!hk) return { ok: false, reason: "NATIVE_MODULE_MISSING" };
    const available = await new Promise<boolean>((resolve) => {
      try {
        hk.isAvailable((err, ok) => resolve(!err && ok));
      } catch {
        resolve(false);
      }
    });
    return available ? { ok: true } : { ok: false, reason: "NOT_INSTALLED" };
  },

  async requestPermission() {
    const hk = await loadHealthKit();
    if (!hk) return false;
    // HealthKit, gizlilik gereği okuma izninin reddedildiğini bildirmez; hata yoksa bağlantı kurulur.
    return new Promise<boolean>((resolve) => {
      try {
        hk.initHealthKit(PERMISSIONS, (err) => resolve(!err));
      } catch {
        resolve(false);
      }
    });
  },

  async readTodaySteps() {
    const hk = await loadHealthKit();
    if (!hk) return null;
    const { start } = todayRange();
    return new Promise<number | null>((resolve) => {
      try {
        hk.getStepCount({ date: start.toISOString(), includeManuallyAdded: true }, (err, res) =>
          resolve(err || typeof res?.value !== "number" ? null : res.value),
        );
      } catch {
        resolve(null);
      }
    });
  },
};
