import { useQuery } from "@tanstack/react-query";
import { Droplets, Moon, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ClientCardSkeleton } from "../components/Skeleton";
import { Avatar, ErrorNote, PageHeader, ProgressBar } from "../components/ui";
import { useApi } from "../lib/auth";
import { adherenceTone, fmtPct, fmtSleep } from "../lib/format";

const STATUS_TR: Record<string, string> = { ACTIVE: "Aktif", INVITED: "Davet gönderildi", DISABLED: "Pasif" };

export function ClientsPage() {
  const api = useApi();
  const [filter, setFilter] = useState("");
  const { data, error, isLoading } = useQuery({ queryKey: ["clients"], queryFn: () => api.listClients() });

  const items = useMemo(() => {
    const f = filter.trim().toLocaleLowerCase("tr-TR");
    return (data?.items ?? []).filter((c) => !f || c.fullName.toLocaleLowerCase("tr-TR").includes(f));
  }, [data, filter]);

  return (
    <>
      <PageHeader
        eyebrow="Danışanlar"
        title="Danışan Listesi"
        action={
          <Link
            to="/clients/new"
            className="inline-flex items-center gap-2 rounded-xl bg-accent-gold-dark px-4 py-2.5 text-sm font-medium text-white shadow-soft transition hover:bg-[#8a6b3d]"
          >
            <Plus className="h-4 w-4" /> Yeni Danışan
          </Link>
        }
      />
      <ErrorNote error={error} />
      <div className="relative mb-6 max-w-sm">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-accent-gold"
          aria-hidden
        />
        <input
          className="input pl-9"
          placeholder="Danışan ara…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {isLoading && [0, 1, 2].map((i) => <ClientCardSkeleton key={i} />)}
        {items.map((c) => (
          <Link
            key={c.clientId}
            to={`/clients/${c.clientId}`}
            className="card group p-5 transition hover:-translate-y-0.5 hover:border-accent-gold/60"
          >
            <div className="flex items-center gap-4">
              <Avatar name={c.fullName} size="lg" src={c.avatarUrl} />
              <div className="min-w-0">
                <p className="truncate font-serif text-lg text-text-primary group-hover:text-accent-gold-dark">
                  {c.fullName}
                </p>
                <p className="text-xs text-text-secondary">{STATUS_TR[c.status] ?? c.status}</p>
              </div>
              <p className="num ml-auto font-serif text-3xl text-text-primary">
                {fmtPct(c.day?.adherencePct)}
              </p>
            </div>
            <div className="mt-4">
              <ProgressBar
                value={c.day?.adherencePct}
                tone={adherenceTone(c.day?.adherencePct)}
                label="Günlük uyum"
              />
            </div>
            <div className="mt-4 flex items-center gap-5 text-xs text-text-secondary">
              <span className="flex items-center gap-1.5">
                <Droplets className="h-3.5 w-3.5 text-accent-gold" /> Su {fmtPct(c.day?.waterCompletionPct)}
              </span>
              <span className="flex items-center gap-1.5">
                <Moon className="h-3.5 w-3.5 text-accent-gold" /> {fmtSleep(c.day?.sleepDurationHours)}
              </span>
              <span className="num ml-auto">{c.targets.kcal} kcal hedef</span>
            </div>
          </Link>
        ))}
      </div>
      {!isLoading && items.length === 0 && (
        <p className="py-10 text-center text-sm text-text-secondary">Kayıtlı danışan bulunamadı.</p>
      )}
    </>
  );
}
