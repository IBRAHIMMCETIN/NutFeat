import type { ReviewStatus } from "@nutfeat/shared";
import { AlertTriangle, Check, Clock } from "lucide-react";

/** İnceleme durumu rozeti: Onaylandı (adaçayı), İnceleme bekliyor (kehribar), Plana Uygun Değil (terracotta). */
export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  if (status === "REVIEWED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-status-success/15 px-2.5 py-0.5 text-xs font-medium text-status-success">
        <Check className="h-3 w-3" /> Onaylandı
      </span>
    );
  }
  if (status === "NEEDS_REVISION") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-status-danger/10 px-2.5 py-0.5 text-xs font-medium text-status-danger">
        <AlertTriangle className="h-3 w-3" /> Plana Uygun Değil
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-status-warning/15 px-2.5 py-0.5 text-xs font-medium text-status-warning">
      <Clock className="h-3 w-3" /> İnceleme bekliyor
    </span>
  );
}
