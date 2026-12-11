import type { MeResponse } from "@nutfeat/shared/client";
import type { QueryClient } from "@tanstack/react-query";
import { ME_QUERY_KEY } from "./me";

/** Bildirim zilinin beslendiği sorgular (bekleyen öğün incelemeleri + tahlil kuyruğu). */
export const PENDING_REVIEWS_KEY = ["reviews", "pending"] as const;
export const PENDING_LABS_KEY = ["labs", "PENDING_REVIEW"] as const;

/** İki ISO zamanından daha yeni olanı (`null` yok sayılır). */
export function latestIso(a: string | null | undefined, b: string | null | undefined): string | null {
  if (!a) return b ?? null;
  if (!b) return a;
  return Date.parse(a) >= Date.parse(b) ? a : b;
}

/** Zil en son açıldıktan sonra oluşturulmuş kayıt mı? (`seenAt` yoksa hepsi yenidir.) */
export function isUnseen(item: { createdAt: string }, seenAt: string | null): boolean {
  return !seenAt || Date.parse(item.createdAt) > Date.parse(seenAt);
}

/** Üst bardaki rozet: zil en son açıldıktan sonra gelen bekleyen inceleme/tahlil sayısı. */
export function countUnseen(items: readonly { createdAt: string }[], seenAt: string | null): number {
  return items.filter((i) => isUnseen(i, seenAt)).length;
}

/** `GET /api/me` önbelleğine yeni "görüldü" zamanını işler (eskiye geri almaz). */
export function applySeen(me: MeResponse | undefined, seenAt: string): MeResponse | undefined {
  if (!me) return me;
  return { ...me, notificationsSeenAt: latestIso(me.notificationsSeenAt, seenAt) };
}

/**
 * Zil açıldığında çalışan "görüldü" mutasyonunun önbellek akışı:
 * optimistic olarak sayaç anında 0'lanır, hata olursa geri alınır, sonunda ilgili sorgular tazelenir.
 */
export function seenMutationHandlers(qc: QueryClient, now: () => Date = () => new Date()) {
  return {
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ME_QUERY_KEY });
      const previous = qc.getQueryData<MeResponse>(ME_QUERY_KEY);
      qc.setQueryData<MeResponse | undefined>(ME_QUERY_KEY, (me) => applySeen(me, now().toISOString()));
      return { previous };
    },
    onError: (_err: unknown, _vars: unknown, ctx: { previous: MeResponse | undefined } | undefined) => {
      if (ctx?.previous) qc.setQueryData(ME_QUERY_KEY, ctx.previous);
    },
    onSuccess: (res: { seenAt: string }) => {
      qc.setQueryData<MeResponse | undefined>(ME_QUERY_KEY, (me) => applySeen(me, res.seenAt));
    },
    onSettled: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ME_QUERY_KEY }),
        qc.invalidateQueries({ queryKey: PENDING_REVIEWS_KEY }),
        qc.invalidateQueries({ queryKey: PENDING_LABS_KEY }),
      ]),
  };
}
