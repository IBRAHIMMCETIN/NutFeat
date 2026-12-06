import { useQuery } from "@tanstack/react-query";
import { PenLine } from "lucide-react";
import { Link } from "react-router";
import { PlanPdfButton } from "../components/PlanPdfButton";
import { ListRowsSkeleton } from "../components/Skeleton";
import { Avatar, Card, ErrorNote, PageHeader } from "../components/ui";
import { formatMacroLine } from "@nutfeat/shared";
import { useApi } from "../lib/auth";

export function DietPlansPage() {
  const api = useApi();
  const { data, error, isLoading } = useQuery({ queryKey: ["clients"], queryFn: () => api.listClients() });

  return (
    <>
      <PageHeader eyebrow="Diyet Planları" title="Plan yazmak için danışan seçin" />
      <ErrorNote error={error} />
      {isLoading && <ListRowsSkeleton />}
      <Card className="divide-y divide-border-soft">
        {(data?.items ?? []).map((c) => (
          <div key={c.clientId} className="flex items-center gap-4 px-6 py-4">
            <Avatar name={c.fullName} src={c.avatarUrl} />
            <div className="min-w-0 flex-1">
              <Link
                to={`/clients/${c.clientId}`}
                className="font-medium text-text-primary hover:text-accent-gold-dark"
              >
                {c.fullName}
              </Link>
              <p className="num text-xs text-text-secondary">Hedef {formatMacroLine(c.targets)}</p>
            </div>
            <PlanPdfButton clientId={c.clientId} clientName={c.fullName} />
            <Link
              to={`/clients/${c.clientId}/diet-plan/new`}
              className="inline-flex items-center gap-2 rounded-xl border border-accent-gold/60 px-3.5 py-2 text-sm text-accent-gold-dark transition hover:bg-bg-elevated"
            >
              <PenLine className="h-4 w-4" /> Plan Yaz
            </Link>
          </div>
        ))}
      </Card>
    </>
  );
}
