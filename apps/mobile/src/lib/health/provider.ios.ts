import type { AppleHealthKit, HealthKitPermissions } from "react-native-health";
import { isExpoGo } from "./env";
import { lastNightRange, mergedSleepHours, todayRange } from "./sync";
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
  // "StepCount" / "SleepAnalysis" = AppleHealthKit.Constants.Permissions.* (sabitlere modül yüklenmeden erişilmez).
  permissions: {
    read: ["StepCount", "SleepAnalysis"] as unknown as HealthKitPermissions["permissions"]["read"],
    write: [],
  },
};

/** HealthKit uyku örneği değerleri: gerçek uyku evreleri ve (evre yoksa) yatakta geçen süre. */
const ASLEEP_VALUES = new Set(["ASLEEP", "CORE", "DEEP", "REM"]);
type SleepSample = { value?: unknown; startDate?: string; endDate?: string };

/** Uyku örneklerinden süre: evre kaydı (Apple Watch) varsa yalnızca uyku evreleri, yoksa INBED. */
export function healthKitSleepHours(
  samples: readonly SleepSample[],
  window: { start: Date; end: Date },
): number {
  const toInterval = (s: SleepSample) => ({ start: s.startDate ?? "", end: s.endDate ?? "" });
  const asleep = samples.filter((s) => ASLEEP_VALUES.has(String(s.value)));
  const source = asleep.length > 0 ? asleep : samples.filter((s) => String(s.value) === "INBED");
  return mergedSleepHours(source.map(toInterval), window);
}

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

  async readLastNightSleepHours() {
    const hk = await loadHealthKit();
    if (!hk) return null;
    const window = lastNightRange();
    return new Promise<number | null>((resolve) => {
      try {
        hk.getSleepSamples(
          { startDate: window.start.toISOString(), endDate: window.end.toISOString(), limit: 200 },
          (err, res) => {
            if (err || !Array.isArray(res)) return resolve(null);
            const hours = healthKitSleepHours(res as unknown as SleepSample[], window);
            resolve(hours > 0 ? hours : null);
          },
        );
      } catch {
        resolve(null);
      }
    });
  },
};
