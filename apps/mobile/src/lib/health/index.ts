import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef } from "react";
import { useAuth } from "../auth";
import { todayIso, useClientId } from "../queries";
import { getItem, setItem } from "../session-store";
import { healthProvider } from "./provider";
import { sleepToSync, stepsToSync, type SleepSource } from "./sync";
import { UNAVAILABLE_MESSAGES_TR } from "./types";

export { healthProvider };
export { sleepToSync, stepsToSync } from "./sync";

const ENABLED_KEY = "nutfeat.health.enabled";
const ENABLED_QUERY = ["health-link-enabled"] as const;

/** Profil anahtarı: sağlık uygulaması bağlantısı açık mı (cihazda saklanır). */
export function useHealthLinkEnabled() {
  return useQuery({
    queryKey: ENABLED_QUERY,
    queryFn: async () => (await getItem(ENABLED_KEY)) === "1",
    staleTime: Infinity,
  });
}

/**
 * Bağlantıyı aç/kapat. Açarken önce cihaz/derleme uygunluğu kontrol edilir, sonra izin istenir;
 * uygun değilse anlaşılır bir Türkçe hata fırlatır (Expo Go'da da çökmez).
 */
export function useToggleHealthLink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (enable: boolean) => {
      if (enable) {
        const availability = await healthProvider.availability();
        if (!availability.ok) throw new Error(UNAVAILABLE_MESSAGES_TR[availability.reason]);
        const granted = await healthProvider.requestPermission();
        if (!granted) {
          throw new Error(
            `${healthProvider.name} adım/uyku okuma izni verilmedi. Ayarlardan izin verip tekrar deneyin.`,
          );
        }
      }
      await setItem(ENABLED_KEY, enable ? "1" : "0");
      return enable;
    },
    onSuccess: (enabled) => qc.setQueryData(ENABLED_QUERY, enabled),
  });
}

/** Senkron için günlük kayıttaki mevcut değerler (`DayView`'dan). */
export interface RecordedDay {
  steps?: number | null;
  sleep?: { durationHours: number; source?: SleepSource } | null;
}

/**
 * Bağlantı açıksa cihazdaki bugünkü adımı ve bir önceki gecenin uyku süresini okuyup günlük kayıtla
 * birleştirir: adımda büyük olan korunur, elle girilen uyku asla ezilmez.
 * Hata sessizce yutulur: otomatik senkron manuel girişi asla engellemez.
 */
export function useHealthSync() {
  const { api } = useAuth();
  const clientId = useClientId();
  const qc = useQueryClient();
  const enabled = useHealthLinkEnabled().data === true;
  const running = useRef(false);

  const sync = useCallback(
    async (
      recorded: RecordedDay | null | undefined,
    ): Promise<{ steps: number | null; sleepHours: number | null }> => {
      const none = { steps: null, sleepHours: null };
      if (!enabled || !clientId || running.current) return none;
      running.current = true;
      try {
        const date = todayIso();
        const [deviceSteps, deviceSleep] = await Promise.all([
          healthProvider.readTodaySteps().catch(() => null),
          healthProvider.readLastNightSleepHours().catch(() => null),
        ]);
        const steps = stepsToSync(recorded?.steps, deviceSteps);
        const sleepHours = sleepToSync(recorded?.sleep, deviceSleep);
        // Adım ve uyku ayrı uç noktalara gider; biri başarısız olsa da diğeri yazılır.
        const results = await Promise.allSettled([
          steps === null ? null : api.upsertSteps(clientId, date, { steps }),
          sleepHours === null
            ? null
            : api.upsertSleep(clientId, date, { durationHours: sleepHours, source: "HEALTH_SYNC" }),
        ]);
        if (steps !== null || sleepHours !== null) {
          await qc.invalidateQueries({ queryKey: ["day", clientId, date] });
        }
        return {
          steps: results[0].status === "fulfilled" ? steps : null,
          sleepHours: results[1].status === "fulfilled" ? sleepHours : null,
        };
      } catch {
        return none;
      } finally {
        running.current = false;
      }
    },
    [api, clientId, enabled, qc],
  );

  return { enabled, sync, providerName: healthProvider.name };
}
