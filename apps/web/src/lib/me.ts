import type { DietitianProfileUpdate, MeResponse } from "@nutfeat/shared/client";
import { useQuery } from "@tanstack/react-query";
import { useApi, useAuth } from "./auth";

export const ME_QUERY_KEY = ["me"] as const;

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

/**
 * Arayüzde gösterilecek ad: veritabanındaki güncel görünen ad (`displayName`, yoksa profil `name`/`fullName`),
 * hiçbiri yoksa oturum (Cognito token) adı. Token'daki ad profil güncellemesinden sonra eskiyebileceği için
 * yalnızca son çaredir.
 */
export function resolveDisplayName(me: MeResponse | undefined, sessionName: string): string {
  const profile = (me?.profile ?? {}) as Record<string, unknown>;
  return str(me?.displayName) ?? str(profile.name) ?? str(profile.fullName) ?? sessionName;
}

/** `PATCH /api/me/profile` yanıtını `GET /api/me` önbelleğine işler (sayfa yenilemeden üst bar/başlık güncellenir). */
export function applyProfileUpdate(
  me: MeResponse | undefined,
  update: DietitianProfileUpdate,
): MeResponse | undefined {
  if (!me) return me;
  return {
    ...me,
    displayName: update.name ?? me.displayName ?? null,
    profile: {
      ...((me.profile ?? {}) as Record<string, unknown>),
      name: update.name,
      title: update.title,
      clinicName: update.clinicName,
    },
    avatarUrl: update.avatarUrl ?? me.avatarUrl ?? null,
    clinicLogoUrl: update.clinicLogoUrl ?? me.clinicLogoUrl ?? null,
  };
}

/** Oturumdaki kullanıcının `GET /api/me` kaydı (tüm panelde tek önbellek anahtarı). */
export function useMe() {
  const api = useApi();
  return useQuery({ queryKey: ME_QUERY_KEY, queryFn: () => api.me(), staleTime: 5 * 60_000 });
}

/** Üst bar, karşılama başlığı vb. için güncel görünen ad. */
export function useDisplayName(): string {
  const { state } = useAuth();
  const me = useMe();
  return resolveDisplayName(me.data, state.status === "signedIn" ? state.user.name : "");
}
