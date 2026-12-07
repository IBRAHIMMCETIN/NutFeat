import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck, History } from "lucide-react";
import { useSearchParams } from "react-router";
import { ReviewCard } from "../components/ReviewCard";
import { ReviewCardSkeleton } from "../components/Skeleton";
import { Card, EmptyState, ErrorNote, PageHeader } from "../components/ui";
import { useApi } from "../lib/auth";

type Tab = "pending" | "reviewed";

/** Öğün İncelemeleri: "Bekleyenler" ve "İncelenenler" (onaylanan + Plana Uygun Değil) sekmeleri. */
export function ReviewsPage() {
  const api = useApi();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get("tab") === "reviewed" ? "reviewed" : "pending";

  const pending = useQuery({
    queryKey: ["reviews", "pending"],
    queryFn: () => api.pendingReviews(),
    refetchInterval: 60_000,
  });
  const history = useQuery({
    queryKey: ["reviews", "history"],
    queryFn: () => api.reviewHistory(40),
    enabled: tab === "reviewed",
  });

  const active = tab === "pending" ? pending : history;
  const items = active.data?.items ?? [];

  const tabButton = (key: Tab, label: string, count?: number) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === key}
      onClick={() => setParams(key === "pending" ? {} : { tab: key })}
      className={`min-h-11 rounded-xl px-4 py-2 text-sm transition lg:min-h-0 ${
        tab === key
          ? "bg-offwhite font-medium text-text-primary ring-1 ring-hairline"
          : "text-text-secondary hover:text-text-primary"
      }`}
    >
      {label}
      {count !== undefined && <span className="num ml-2 text-champagne-gold">{count}</span>}
    </button>
  );

  return (
    <>
      <PageHeader eyebrow="Öğün İncelemeleri" title="Bugünkü Öğün İncelemeleri" />
      <div
        role="tablist"
        className="mb-6 inline-flex gap-1 rounded-2xl border border-hairline bg-champagne/60 p-1"
      >
        {tabButton("pending", "Bekleyenler", pending.data?.items.length)}
        {tabButton("reviewed", "İncelenenler")}
      </div>
      <ErrorNote error={active.error} />
      {active.isLoading && (
        <div className="space-y-4">
          <ReviewCardSkeleton />
          <ReviewCardSkeleton />
        </div>
      )}
      <div className="space-y-4">
        {items.map((item) => (
          <ReviewCard key={`${tab}-${item.clientId}-${item.mealId}`} item={item} mode={tab} />
        ))}
      </div>
      {!active.isLoading && items.length === 0 && (
        <Card className="p-6">
          {tab === "pending" ? (
            <EmptyState icon={<ClipboardCheck className="h-5 w-5" />} title="Bekleyen öğün yok">
              Danışanlarınız öğün fotoğrafı ve gramaj girdiğinde öğünler burada listelenir.
            </EmptyState>
          ) : (
            <EmptyState icon={<History className="h-5 w-5" />} title="Henüz incelenen öğün yok">
              Onayladığınız veya “Plana Uygun Değil” olarak işaretlediğiniz öğünler yorumlarıyla burada
              saklanır.
            </EmptyState>
          )}
        </Card>
      )}
    </>
  );
}
