import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck } from "lucide-react";
import { ReviewCard } from "../components/ReviewCard";
import { ReviewCardSkeleton } from "../components/Skeleton";
import { Card, EmptyState, ErrorNote, PageHeader } from "../components/ui";
import { useApi } from "../lib/auth";

export function ReviewsPage() {
  const api = useApi();
  const { data, error, isLoading } = useQuery({
    queryKey: ["reviews", "pending"],
    queryFn: () => api.pendingReviews(),
    refetchInterval: 60_000,
  });
  const items = data?.items ?? [];

  return (
    <>
      <PageHeader
        eyebrow="Öğün İncelemeleri"
        title="Bugünkü Öğün İncelemeleri"
        action={
          <span className="rounded-full bg-bg-elevated px-3 py-1.5 text-sm text-accent-gold-dark ring-1 ring-border-soft">
            {items.length} bekleyen öğün
          </span>
        }
      />
      <ErrorNote error={error} />
      {isLoading && (
        <div className="space-y-4">
          <ReviewCardSkeleton />
          <ReviewCardSkeleton />
        </div>
      )}
      <div className="space-y-4">
        {items.map((item) => (
          <ReviewCard key={`${item.clientId}-${item.mealId}`} item={item} />
        ))}
      </div>
      {!isLoading && items.length === 0 && (
        <Card className="p-6">
          <EmptyState icon={<ClipboardCheck className="h-5 w-5" />} title="Bekleyen öğün yok">
            Danışanlarınız öğün fotoğrafı ve gramaj girdiğinde öğünler burada listelenir.
          </EmptyState>
        </Card>
      )}
    </>
  );
}
