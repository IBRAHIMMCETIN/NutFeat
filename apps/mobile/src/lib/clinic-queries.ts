import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useAuth } from "./auth";

/** Klinik Modu sorguları yalnızca diyetisyen oturumunda çalışır. */
function useIsDietitian(): boolean {
  const { state } = useAuth();
  return state.status === "signedIn" && state.user.role === "DIETITIAN";
}

/** Danışan listesi (sayfalı) + bugünkü özet + güncel kilo / son aktivite. */
export function useClinicClients() {
  const { api } = useAuth();
  const enabled = useIsDietitian();
  const q = useInfiniteQuery({
    queryKey: ["clinic-clients"],
    enabled,
    queryFn: ({ pageParam }) =>
      api.listClients({ include: "insights", ...(pageParam ? { cursor: pageParam } : {}) }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    refetchInterval: 120_000,
  });
  const items = useMemo(() => q.data?.pages.flatMap((p) => p.items) ?? [], [q.data]);
  return { ...q, items, date: q.data?.pages[0]?.date };
}

/** Üst KPI'lar: aktif danışan, bekleyen öğün, ortalama günlük uyum. */
export function useClinicDashboard() {
  const { api } = useAuth();
  return useQuery({
    queryKey: ["clinic-dashboard"],
    enabled: useIsDietitian(),
    refetchInterval: 120_000,
    queryFn: () => api.dashboard(),
  });
}

/** Konuşma kutusu + toplam okunmamış (sekme rozeti); 15 sn'de bir yoklanır. */
export function useMessageThreads() {
  const { api } = useAuth();
  return useQuery({
    queryKey: ["message-threads"],
    enabled: useIsDietitian(),
    refetchInterval: 15_000,
    queryFn: () => api.messageThreads(),
  });
}

/** Değerlendirme bekleyen tahliller (sayfalı); KPI kartı ve inceleme kuyruğu aynı önbelleği paylaşır. */
export function usePendingLabs() {
  const { api } = useAuth();
  const enabled = useIsDietitian();
  return useInfiniteQuery({
    queryKey: ["clinic-lab-queue"],
    queryFn: ({ pageParam }) => api.labQueue("PENDING_REVIEW", pageParam ?? undefined),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    refetchInterval: 4 * 60_000,
    enabled,
  });
}
