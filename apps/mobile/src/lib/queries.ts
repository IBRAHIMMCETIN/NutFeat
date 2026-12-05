import { ApiError } from "@nutfeat/shared/client";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./auth";

/** Danışanın aktif diyet planı (yoksa `null`). Kapsam API'de JWT'deki clientId ile doğrulanır. */
export function useActivePlan() {
  const { api, state } = useAuth();
  const clientId = state.status === "signedIn" ? state.user.clientId : "";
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

export function useMe() {
  const { api, state } = useAuth();
  return useQuery({ queryKey: ["me"], queryFn: api.me, enabled: state.status === "signedIn" });
}
