import { isoDateInTimeZone } from "@nutfeat/shared";
import { ApiError } from "@nutfeat/shared/client";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./auth";

/** Oturumdaki danışanın kimliği (API kapsamı yine JWT'den doğrulanır). */
export function useClientId(): string {
  const { state } = useAuth();
  return state.status === "signedIn" ? state.user.clientId : "";
}

/** Danışanın aktif diyet planı (yoksa `null`). */
export function useActivePlan() {
  const { api } = useAuth();
  const clientId = useClientId();
  return useQuery({
    queryKey: ["activePlan", clientId],
    enabled: !!clientId,
    queryFn: async () => {
      try {
        return await api.activeDietPlan(clientId);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }
    },
  });
}

export const todayIso = () => isoDateInTimeZone(new Date());

/** Bugünün özeti, öğün kayıtları, su ve uyku (ana sayfa kalori halkası bundan beslenir). */
export function useToday() {
  const { api } = useAuth();
  const clientId = useClientId();
  const date = todayIso();
  return useQuery({
    queryKey: ["day", clientId, date],
    enabled: !!clientId,
    queryFn: () => api.getDay(clientId, date),
  });
}

/** Galeri: son 30 günün öğün kayıtları (fotoğraf + diyetisyen onay/yorum durumu). */
export function useMealHistory() {
  const { api } = useAuth();
  const clientId = useClientId();
  return useQuery({
    queryKey: ["mealLogs", clientId],
    enabled: !!clientId,
    queryFn: () => api.mealLogs(clientId, 30),
  });
}

export function useMe() {
  const { api, state } = useAuth();
  return useQuery({ queryKey: ["me"], queryFn: api.me, enabled: state.status === "signedIn" });
}

/** Vücut ölçümleri (Tanita + ev ölçümleri) ve alan bazlı farklar. */
export function useMeasurements() {
  const { api } = useAuth();
  const clientId = useClientId();
  return useQuery({
    queryKey: ["measurements", clientId],
    enabled: !!clientId,
    queryFn: () => api.measurements(clientId),
  });
}

/** Danışanın tahlilleri (dosya bağlantıları 5 dk geçerlidir; ekran her açıldığında tazelenir). */
export function useLabs() {
  const { api } = useAuth();
  const clientId = useClientId();
  return useQuery({
    queryKey: ["labs", clientId],
    enabled: !!clientId,
    staleTime: 60_000,
    queryFn: () => api.labResults(clientId),
  });
}

/** Bildirim merkezi (diyetisyen yorumu, tahlil değerlendirmesi, yeni plan, Tanita). */
export function useNotifications() {
  const { api, state } = useAuth();
  return useQuery({
    queryKey: ["notifications"],
    enabled: state.status === "signedIn",
    refetchInterval: 60_000,
    queryFn: () => api.notifications(),
  });
}

/** Danışanın randevuları + yaklaşan sonraki randevu (ana sayfa kartı). */
export function useAppointments() {
  const { api } = useAuth();
  const clientId = useClientId();
  return useQuery({
    queryKey: ["appointments", clientId],
    enabled: !!clientId,
    refetchInterval: 120_000,
    queryFn: () => api.clientAppointments(clientId),
  });
}

/** Aktif plandaki besinlerin katalog kayıtları (alışveriş listesi kategorileri için). */
export function usePlanFoods(foodIds: readonly string[]) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ["foods-by-ids", foodIds.join(",")],
    enabled: foodIds.length > 0,
    staleTime: 10 * 60_000,
    queryFn: () => api.foodsByIds(foodIds),
  });
}

/** Diyetisyenden gelen okunmamış mesaj sayısı (ana ekran "Diyetisyenime Yaz" rozeti). */
export function useUnreadMessages() {
  const { api } = useAuth();
  const clientId = useClientId();
  return useQuery({
    queryKey: ["messages-unread", clientId],
    enabled: !!clientId,
    refetchInterval: 60_000,
    queryFn: async () => (await api.messages(clientId, { limit: 1 })).unread,
  });
}
