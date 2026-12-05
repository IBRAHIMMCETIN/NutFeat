import { LAB_STATUS_LABELS_TR, type ReviewStatus } from "@nutfeat/shared";
import { useQuery } from "@tanstack/react-query";
import { FlaskConical } from "lucide-react";
import { useState } from "react";
import { LabReviewCard } from "../components/LabReviewCard";
import { ReviewCardSkeleton } from "../components/Skeleton";
import { EmptyState, ErrorNote, PageHeader } from "../components/ui";
import { useApi } from "../lib/auth";

const TABS: ReviewStatus[] = ["PENDING_REVIEW", "REVIEWED", "NEEDS_REVISION"];

/** Tahliller: danışanların yüklediği PDF/görsel tahlillerin kuyruğu, önizleme ve değerlendirme. */
export function LabsPage() {
  const api = useApi();
  const [tab, setTab] = useState<ReviewStatus>("PENDING_REVIEW");
  const { data, isLoading, error } = useQuery({
    queryKey: ["labs", tab],
    queryFn: () => api.labQueue(tab),
    refetchInterval: tab === "PENDING_REVIEW" ? 60_000 : false,
  });
  const items = data?.items ?? [];

  return (
    <>
      <PageHeader eyebrow="Tahliller" title="Tahlil Arşivi" />
      <div className="mb-6 flex gap-2" role="tablist">
        {TABS.map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={tab === s}
            type="button"
            onClick={() => setTab(s)}
            className={`rounded-full px-4 py-2 text-sm transition ${
              tab === s
                ? "bg-champagne font-medium text-text-primary ring-1 ring-hairline"
                : "text-text-secondary hover:bg-bg-elevated"
            }`}
          >
            {LAB_STATUS_LABELS_TR[s]}
          </button>
        ))}
      </div>
      <ErrorNote error={error} />
      {isLoading && (
        <div className="space-y-4">
          <ReviewCardSkeleton />
          <ReviewCardSkeleton />
        </div>
      )}
      {!isLoading && items.length === 0 && (
        <EmptyState icon={<FlaskConical className="h-5 w-5" />} title="Bu listede tahlil yok">
          Danışanlarınız mobil uygulamanın Tahlil sekmesinden PDF veya fotoğraf yüklediğinde burada görünür.
        </EmptyState>
      )}
      <div className="space-y-4">
        {items.map((lab) => (
          <LabReviewCard key={lab.labId} lab={lab} showClient />
        ))}
      </div>
    </>
  );
}
