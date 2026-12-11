import { MEAL_TYPE_LABELS_TR } from "@nutfeat/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useApi } from "../lib/auth";
import { useMe } from "../lib/me";
import {
  PENDING_LABS_KEY,
  PENDING_REVIEWS_KEY,
  countUnseen,
  isUnseen,
  latestIso,
  seenMutationHandlers,
} from "../lib/notifications";
import { Bone } from "./Skeleton";

/**
 * Bildirim açılır penceresi: buzlu cam yüzey + 1px sıcak kenarlık; bekleyen öğün incelemelerini listeler.
 * Rozet, zil en son açıldıktan sonra gelen kayıtları sayar; zili açmak sayacı anında sıfırlar
 * (`POST /api/me/notifications/seen`, sunucuda kalıcı).
 */
export function NotificationsMenu() {
  const api = useApi();
  const qc = useQueryClient();
  const me = useMe();
  const [open, setOpen] = useState(false);
  /** me henüz yüklenmemişken de sayacın anında 0'lanması için yerel optimistic değer. */
  const [localSeenAt, setLocalSeenAt] = useState<string | null>(null);
  /** Pencere açılmadan önceki "görüldü" zamanı: yeni kayıtları noktayla vurgulamak için. */
  const [highlightSince, setHighlightSince] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const reviews = useQuery({
    queryKey: PENDING_REVIEWS_KEY,
    queryFn: () => api.pendingReviews(),
    refetchInterval: 60_000,
  });
  const labs = useQuery({
    queryKey: PENDING_LABS_KEY,
    queryFn: () => api.labQueue("PENDING_REVIEW"),
    refetchInterval: 60_000,
  });
  const items = reviews.data?.items ?? [];
  const labItems = labs.data?.items ?? [];
  const total = items.length + labItems.length;
  const seenAt = latestIso(me.data?.notificationsSeenAt, localSeenAt);
  const unseen = countUnseen([...items, ...labItems], seenAt);

  const handlers = seenMutationHandlers(qc);
  const markSeen = useMutation({
    mutationFn: () => api.markNotificationsSeen(),
    onMutate: async () => {
      setLocalSeenAt(new Date().toISOString());
      return handlers.onMutate();
    },
    onError: (err, vars, ctx) => {
      setLocalSeenAt(null);
      handlers.onError(err, vars, ctx);
    },
    onSuccess: handlers.onSuccess,
    onSettled: handlers.onSettled,
  });

  const toggle = () => {
    if (!open) {
      setHighlightSince(seenAt);
      if (unseen > 0) markSeen.mutate();
    }
    setOpen((v) => !v);
  };

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={toggle}
        className="relative rounded-full p-2 text-text-secondary transition hover:bg-champagne hover:text-champagne-gold"
        aria-label={`Bildirimler${unseen ? ` (${unseen} okunmamış)` : ""}`}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" strokeWidth={1.6} />
        {unseen > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-champagne-gold px-1 text-[10px] font-semibold text-offwhite">
            {unseen}
          </span>
        )}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Bildirimler"
          className="glass absolute right-0 top-12 z-30 w-80 rounded-2xl border p-2"
        >
          <p className="px-3 pb-2 pt-1 font-serif text-lg text-text-primary">Bildirimler</p>
          {reviews.isLoading && (
            <div className="space-y-2 p-2">
              <Bone className="h-10 w-full" />
              <Bone className="h-10 w-full" />
            </div>
          )}
          {!reviews.isLoading && total === 0 && (
            <p className="px-3 py-4 text-sm text-text-secondary">Bekleyen öğün veya tahlil incelemesi yok.</p>
          )}
          <ul className="max-h-80 overflow-auto">
            {labItems.slice(0, 4).map((lab) => (
              <li key={lab.labId}>
                <Link
                  to="/labs"
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-2.5 transition hover:bg-champagne/70"
                >
                  <p className="text-sm text-text-primary">
                    {isUnseen(lab, highlightSince) && (
                      <span
                        className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-champagne-gold align-middle"
                        aria-label="Yeni"
                      />
                    )}
                    <span className="font-medium">{lab.clientName}</span> yeni tahlil yükledi
                  </p>
                  <p className="text-xs text-text-secondary">{lab.title} · değerlendirme bekliyor</p>
                </Link>
              </li>
            ))}
            {items.slice(0, 6).map((item) => (
              <li key={`${item.clientId}-${item.mealId}`}>
                <Link
                  to="/reviews"
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-2.5 transition hover:bg-champagne/70"
                >
                  <p className="text-sm text-text-primary">
                    {isUnseen(item, highlightSince) && (
                      <span
                        className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-champagne-gold align-middle"
                        aria-label="Yeni"
                      />
                    )}
                    <span className="font-medium">{item.clientName}</span>{" "}
                    {MEAL_TYPE_LABELS_TR[item.mealType]} öğününü kaydetti
                  </p>
                  <p className="text-xs text-text-secondary">{item.totals.kcal} kcal · inceleme bekliyor</p>
                </Link>
              </li>
            ))}
          </ul>
          {items.length > 0 && (
            <Link
              to="/reviews"
              onClick={() => setOpen(false)}
              className="mt-1 block rounded-xl border-t border-hairline px-3 py-2 text-center text-sm text-champagne-gold"
            >
              Tüm incelemeler
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
