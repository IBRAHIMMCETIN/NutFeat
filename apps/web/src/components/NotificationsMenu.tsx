import { MEAL_TYPE_LABELS_TR } from "@nutfeat/shared";
import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useApi } from "../lib/auth";
import { Bone } from "./Skeleton";

/** Bildirim açılır penceresi: buzlu cam yüzey + 1px sıcak kenarlık; bekleyen öğün incelemelerini listeler. */
export function NotificationsMenu() {
  const api = useApi();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const reviews = useQuery({
    queryKey: ["reviews", "pending"],
    queryFn: () => api.pendingReviews(),
    refetchInterval: 60_000,
  });
  const items = reviews.data?.items ?? [];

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
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-full p-2 text-text-secondary transition hover:bg-champagne hover:text-champagne-gold"
        aria-label={`Bildirimler${items.length ? ` (${items.length})` : ""}`}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" strokeWidth={1.6} />
        {items.length > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-champagne-gold px-1 text-[10px] font-semibold text-offwhite">
            {items.length}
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
          {!reviews.isLoading && items.length === 0 && (
            <p className="px-3 py-4 text-sm text-text-secondary">Bekleyen öğün incelemesi yok.</p>
          )}
          <ul className="max-h-80 overflow-auto">
            {items.slice(0, 6).map((item) => (
              <li key={`${item.clientId}-${item.mealId}`}>
                <Link
                  to="/reviews"
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-2.5 transition hover:bg-champagne/70"
                >
                  <p className="text-sm text-text-primary">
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
