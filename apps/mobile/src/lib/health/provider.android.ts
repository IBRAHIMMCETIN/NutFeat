import { isExpoGo } from "./env";
import { lastNightRange, mergedSleepHours, todayRange } from "./sync";
import type { HealthProvider } from "./types";

import type * as HealthConnectModule from "react-native-health-connect";

type HealthConnect = typeof HealthConnectModule;

/**
 * Google Health Connect. Yerel modül (TurboModule) Expo Go'da yoktur ve içe aktarımda hata fırlatır;
 * bu yüzden dinamik yüklenir, hata yakalanır ve uygulama manuel adım girişiyle çalışmaya devam eder.
 */
let cached: Promise<HealthConnect | null> | null = null;
function loadHealthConnect(): Promise<HealthConnect | null> {
  if (isExpoGo()) return Promise.resolve(null);
  cached ??= import("react-native-health-connect").then((m) => m as HealthConnect).catch(() => null);
  return cached;
}

let initialized = false;
async function ready(): Promise<HealthConnect | null> {
  const hc = await loadHealthConnect();
  if (!hc) return null;
  try {
    if (!initialized) initialized = await hc.initialize();
    return initialized ? hc : null;
  } catch {
    return null;
  }
}

type Granted = readonly { accessType?: string; recordType?: string }[];
const hasRead = (granted: Granted, recordType: string) =>
  granted.some((p) => p.accessType === "read" && p.recordType === recordType);
const hasStepsRead = (granted: Granted) => hasRead(granted, "Steps");

/** Health Connect uyku evreleri: 2 uyuyor, 4 hafif, 5 derin, 6 REM (1/3/7 = uyanık / yataktan çıktı). */
const ASLEEP_STAGES = new Set([2, 4, 5, 6]);
type SleepSession = {
  startTime: string;
  endTime: string;
  stages?: { startTime: string; endTime: string; stage: number }[];
};

/** Oturumlardan süre: uyku evresi kaydı varsa yalnızca uyku evreleri, yoksa oturumun tamamı sayılır. */
export function sleepSessionHours(
  sessions: readonly SleepSession[],
  window: { start: Date; end: Date },
): number {
  const intervals = sessions.flatMap((s) => {
    const asleep = (s.stages ?? []).filter((st) => ASLEEP_STAGES.has(st.stage));
    return asleep.length > 0
      ? asleep.map((st) => ({ start: st.startTime, end: st.endTime }))
      : [{ start: s.startTime, end: s.endTime }];
  });
  return mergedSleepHours(intervals, window);
}

export const healthProvider: HealthProvider = {
  name: "Health Connect",

  async availability() {
    const hc = await loadHealthConnect();
    if (!hc) return { ok: false, reason: "NATIVE_MODULE_MISSING" };
    try {
      const status = await hc.getSdkStatus();
      return status === hc.SdkAvailabilityStatus.SDK_AVAILABLE
        ? { ok: true }
        : { ok: false, reason: "NOT_INSTALLED" };
    } catch {
      return { ok: false, reason: "NATIVE_MODULE_MISSING" };
    }
  },

  async requestPermission() {
    const hc = await ready();
    if (!hc) return false;
    try {
      const granted = await hc.requestPermission([
        { accessType: "read", recordType: "Steps" },
        { accessType: "read", recordType: "SleepSession" },
      ]);
      return hasStepsRead(granted);
    } catch {
      return false;
    }
  },

  async readTodaySteps() {
    const hc = await ready();
    if (!hc) return null;
    try {
      if (!hasStepsRead(await hc.getGrantedPermissions())) return null;
      const { start, end } = todayRange();
      const res = await hc.aggregateRecord({
        recordType: "Steps",
        timeRangeFilter: { operator: "between", startTime: start.toISOString(), endTime: end.toISOString() },
      });
      return typeof res.COUNT_TOTAL === "number" ? res.COUNT_TOTAL : null;
    } catch {
      return null;
    }
  },

  async readLastNightSleepHours() {
    const hc = await ready();
    if (!hc) return null;
    try {
      if (!hasRead(await hc.getGrantedPermissions(), "SleepSession")) return null;
      const window = lastNightRange();
      const res = await hc.readRecords("SleepSession", {
        timeRangeFilter: {
          operator: "between",
          startTime: window.start.toISOString(),
          endTime: window.end.toISOString(),
        },
      });
      const hours = sleepSessionHours(res.records as unknown as SleepSession[], window);
      return hours > 0 ? hours : null;
    } catch {
      return null;
    }
  },
};
