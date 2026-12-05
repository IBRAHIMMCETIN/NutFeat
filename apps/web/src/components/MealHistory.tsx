import { MEAL_TYPE_LABELS_TR } from "@nutfeat/shared";
import { useQuery } from "@tanstack/react-query";
import { ImageOff } from "lucide-react";
import { Link } from "react-router";
import { useApi } from "../lib/auth";
import { MacroLine } from "./MacroLine";
import { Bone } from "./Skeleton";
import { ReviewStatusBadge } from "./ReviewStatusBadge";
import { Card, EmptyState, ErrorNote, SectionTitle } from "./ui";

/** Danışan profilinde son 14 günün öğün kayıtları ve inceleme durumları (kompakt). */
export function MealHistory({ clientId }: { clientId: string }) {
  const api = useApi();
  const history = useQuery({
    queryKey: ["client-meals", clientId],
    queryFn: () => api.mealLogs(clientId, 14),
  });
  const items = history.data?.items ?? [];

  return (
    <Card className="mt-6 p-6">
      <SectionTitle
        action={
          <Link to="/reviews" className="text-sm text-champagne-gold hover:underline">
            Öğün İncelemeleri
          </Link>
        }
      >
        Öğün Geçmişi
      </SectionTitle>
      <ErrorNote error={history.error} />
      {history.isLoading && (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Bone key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      )}
      {!history.isLoading && items.length === 0 && (
        <EmptyState icon={<ImageOff className="h-5 w-5" />} title="Son 14 günde öğün kaydı yok" />
      )}
      <ul className="divide-y divide-hairline">
        {items.map((m) => (
          <li key={m.mealId} className="flex items-start gap-4 py-3">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-champagne ring-1 ring-hairline">
              {m.photoUrl && <img src={m.photoUrl} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium text-text-primary">{MEAL_TYPE_LABELS_TR[m.mealType]}</p>
                <span className="text-xs text-text-secondary">
                  {new Intl.DateTimeFormat("tr-TR", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(m.createdAt))}
                </span>
                <ReviewStatusBadge status={m.reviewStatus} />
              </div>
              <MacroLine macros={m.totals} className="text-xs text-text-secondary" />
              <p className="truncate text-xs text-text-secondary">{m.items.map((i) => i.name).join(", ")}</p>
              {m.dietitianComment && <p className="mt-1 text-sm text-text-primary">“{m.dietitianComment}”</p>}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
