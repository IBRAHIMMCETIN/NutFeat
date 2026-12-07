import { useAuth } from "./auth";
import { useMe } from "./queries";

/** Diyetisyenin görünen adı: veritabanındaki güncel profil, yoksa token'daki ad. */
export function useDisplayName(): string {
  const { state } = useAuth();
  const me = useMe();
  return me.data?.displayName ?? (state.status === "signedIn" ? state.user.name : "");
}
