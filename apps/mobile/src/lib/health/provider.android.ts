import { isExpoGo } from "./env";
import { todayRange } from "./sync";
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

const hasStepsRead = (granted: readonly { accessType?: string; recordType?: string }[]) =>
  granted.some((p) => p.accessType === "read" && p.recordType === "Steps");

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
      const granted = await hc.requestPermission([{ accessType: "read", recordType: "Steps" }]);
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
};
