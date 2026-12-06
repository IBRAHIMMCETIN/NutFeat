import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef } from "react";
import { useAuth } from "../auth";
import { todayIso, useClientId } from "../queries";
import { getItem, setItem } from "../session-store";
import { healthProvider } from "./provider";
import { stepsToSync } from "./sync";
import { UNAVAILABLE_MESSAGES_TR } from "./types";

export { healthProvider };
export { stepsToSync } from "./sync";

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
            `${healthProvider.name} adım okuma izni verilmedi. Ayarlardan izin verip tekrar deneyin.`,
          );
        }
      }
      await setItem(ENABLED_KEY, enable ? "1" : "0");
      return enable;
    },
    onSuccess: (enabled) => qc.setQueryData(ENABLED_QUERY, enabled),
  });
}

/**
 * Bağlantı açıksa cihazdaki bugünkü adımı okuyup günlük kayıtla birleştirir (büyük olan korunur).
 * Hata sessizce yutulur: otomatik senkron manuel girişi asla engellemez.
 */
export function useHealthStepsSync() {
  const { api } = useAuth();
  const clientId = useClientId();
  const qc = useQueryClient();
  const enabled = useHealthLinkEnabled().data === true;
  const running = useRef(false);

  const sync = useCallback(
    async (recordedSteps: number | null | undefined): Promise<number | null> => {
      if (!enabled || !clientId || running.current) return null;
      running.current = true;
      try {
        const next = stepsToSync(recordedSteps, await healthProvider.readTodaySteps());
        if (next === null) return null;
        const date = todayIso();
        await api.upsertSteps(clientId, date, { steps: next });
        await qc.invalidateQueries({ queryKey: ["day", clientId, date] });
        return next;
      } catch {
        return null;
      } finally {
        running.current = false;
      }
    },
    [api, clientId, enabled, qc],
  );

  return { enabled, sync, providerName: healthProvider.name };
}
