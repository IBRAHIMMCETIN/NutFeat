import { SLEEP_QUALITY_LABELS_TR } from "@nutfeat/shared";
import { useQuery } from "@tanstack/react-query";
import { Droplets, Footprints, Moon } from "lucide-react";
import { useApi } from "../lib/auth";
import { fmtInt, fmtLiters, fmtPct, fmtSleep } from "../lib/format";
import { Bone } from "./Skeleton";
import { Card, ProgressBar, SectionTitle } from "./ui";

const weekday = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", { weekday: "short" }).format(new Date(`${iso}T12:00:00`));

/** Danışan profili: son 7 günün su, uyku, adım ve uyum özeti (danışanın mobil kayıtlarından canlı). */
export function WeeklyWellness({ clientId }: { clientId: string }) {
  const api = useApi();
  const { data, isLoading } = useQuery({
    queryKey: ["summaries", clientId, 7],
    queryFn: () => api.daySummaries(clientId, 7),
    refetchInterval: 60_000,
  });
  const days = data?.items ?? [];
  const logged = days.filter((d) => d.waterConsumedMl > 0);
  const slept = days.filter((d) => d.sleepDurationHours !== null);
  const avgWater = logged.length ? logged.reduce((s, d) => s + d.waterConsumedMl, 0) / logged.length : 0;
  const avgSleep = slept.length
    ? slept.reduce((s, d) => s + (d.sleepDurationHours ?? 0), 0) / slept.length
    : null;

  return (
    <Card className="p-6">
      <SectionTitle>Son 7 Gün · Su, Uyku & Adım</SectionTitle>
      <div className="mb-5 grid grid-cols-2 gap-3 text-sm md:grid-cols-3">
        <div className="rounded-xl bg-bg-surface px-4 py-3 ring-1 ring-border-soft">
          <p className="flex items-center gap-1.5 text-text-secondary">
            <Droplets className="h-4 w-4 text-accent-gold" /> Ortalama su
          </p>
          <p className="num mt-1 font-serif text-2xl">{logged.length ? fmtLiters(avgWater) : "—"}</p>
        </div>
        <div className="rounded-xl bg-bg-surface px-4 py-3 ring-1 ring-border-soft">
          <p className="flex items-center gap-1.5 text-text-secondary">
            <Moon className="h-4 w-4 text-accent-gold" /> Ortalama uyku
          </p>
          <p className="num mt-1 font-serif text-2xl">{fmtSleep(avgSleep)}</p>
        </div>
        <div className="rounded-xl bg-bg-surface px-4 py-3 ring-1 ring-border-soft">
          <p className="flex items-center gap-1.5 text-text-secondary">
            <Footprints className="h-4 w-4 text-accent-gold" /> Ortalama adım
          </p>
          <p className="num mt-1 font-serif text-2xl">
            {typeof data?.avgSteps === "number" ? fmtInt(data.avgSteps) : "—"}
          </p>
        </div>
      </div>
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Bone key={i} className="h-8 w-full" />
          ))}
        </div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-text-secondary">
              <th className="pb-2 font-medium">Gün</th>
              <th className="pb-2 font-medium">Su</th>
              <th className="pb-2 font-medium">Uyku</th>
              <th className="pb-2 font-medium">Adım</th>
              <th className="pb-2 text-right font-medium">Uyum</th>
            </tr>
          </thead>
          <tbody>
            {[...days].reverse().map((d) => (
              <tr key={d.date} className="border-t border-hairline">
                <td className="py-2.5 capitalize text-text-primary">{weekday(d.date)}</td>
                <td className="py-2.5 pr-4">
                  <div className="flex items-center gap-2">
                    <span className="num w-14 shrink-0 text-text-primary">
                      {d.waterConsumedMl ? fmtLiters(d.waterConsumedMl) : "—"}
                    </span>
                    <div className="hidden w-20 sm:block">
                      <ProgressBar
                        value={d.waterCompletionPct}
                        tone={(d.waterCompletionPct ?? 0) >= 100 ? "success" : "gold"}
                        label="Su hedefi"
                      />
                    </div>
                  </div>
                </td>
                <td className="py-2.5 text-text-secondary">
                  {fmtSleep(d.sleepDurationHours)}
                  {d.sleepQuality ? (
                    <span className="ml-1 hidden text-xs sm:inline">
                      · {SLEEP_QUALITY_LABELS_TR[d.sleepQuality]}
                    </span>
                  ) : null}
                </td>
                <td className="num py-2.5 text-text-secondary">{d.steps ? fmtInt(d.steps) : "—"}</td>
                <td className="num py-2.5 text-right text-text-primary">{fmtPct(d.adherencePct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
