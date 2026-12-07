import { DEFAULT_STEPS_TARGET } from "@nutfeat/shared";
import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck, HeartPulse, Sparkles, Users } from "lucide-react";
import { Link } from "react-router";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { KpiCard } from "../components/KpiCard";
import { KpiSkeleton, ReviewCardSkeleton, TableRowsSkeleton } from "../components/Skeleton";
import { ReviewCard } from "../components/ReviewCard";
import { Avatar, Card, EmptyState, ErrorNote, PageHeader, ProgressBar, SectionTitle } from "../components/ui";
import { useApi } from "../lib/auth";
import { useDisplayName } from "../lib/me";
import { adherenceTone, fmtDateLong, fmtInt, fmtLiters, fmtPct, fmtSleep } from "../lib/format";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Günaydın";
  if (h < 18) return "İyi günler";
  return "İyi akşamlar";
}

export function OverviewPage() {
  const api = useApi();
  const displayName = useDisplayName();
  const { data, error, isLoading } = useQuery({ queryKey: ["dashboard"], queryFn: () => api.dashboard() });
  const reviews = useQuery({
    queryKey: ["reviews", "pending"],
    queryFn: () => api.pendingReviews(),
    refetchInterval: 60_000,
  });
  const name = displayName.split(" ").slice(0, 2).join(" ");

  const chart = (data?.clients ?? [])
    .filter((c) => c.day?.adherencePct !== null && c.day?.adherencePct !== undefined)
    .map((c) => ({ name: c.fullName.split(" ")[0], pct: c.day!.adherencePct! }));

  return (
    <>
      <PageHeader
        eyebrow={data ? fmtDateLong(data.date) : "Genel Bakış"}
        title={
          <>
            {greeting()}, <span className="text-accent-gold-dark">{name}</span>
          </>
        }
      />
      <ErrorNote error={error} />

      {isLoading ? (
        <div className="grid gap-5 md:grid-cols-3">
          <KpiSkeleton />
          <KpiSkeleton />
          <KpiSkeleton />
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          <KpiCard
            label="Aktif Danışan"
            icon={Users}
            value={isLoading ? "—" : fmtInt(data?.activeClientsCount ?? 0)}
          />
          <KpiCard
            label="Bekleyen Öğün"
            icon={ClipboardCheck}
            value={
              isLoading
                ? "—"
                : `${fmtInt(data?.pendingMealsCount ?? 0)}${data?.pendingMealsCapped ? "+" : ""}`
            }
            hint="İncelemenizi bekleyen öğün kayıtları"
          />
          <KpiCard
            label="Günlük Uyum"
            icon={HeartPulse}
            value={isLoading ? "—" : fmtPct(data?.avgDailyAdherencePct)}
            hint="Bugün kayıt giren danışanların ortalaması"
          />
        </div>
      )}

      <Card className="mt-8 p-6">
        <SectionTitle
          action={
            reviews.data && reviews.data.items.length > 3 ? (
              <Link to="/reviews" className="text-sm text-accent-gold-dark hover:underline">
                Tümünü gör ({reviews.data.items.length})
              </Link>
            ) : undefined
          }
        >
          Bugünkü Öğün İncelemeleri
        </SectionTitle>
        <ErrorNote error={reviews.error} />
        {reviews.isLoading && <ReviewCardSkeleton />}
        <div className="space-y-4">
          {(reviews.data?.items ?? []).slice(0, 3).map((item) => (
            <ReviewCard key={`${item.clientId}-${item.mealId}`} item={item} compact />
          ))}
        </div>
        {reviews.data && reviews.data.items.length === 0 && (
          <EmptyState icon={<Sparkles className="h-5 w-5" />} title="Bekleyen öğün yok">
            Danışanlarınız mobil uygulamadan öğün fotoğrafı ve gramaj girdiğinde öğünler burada
            <strong className="font-medium text-text-primary"> Yorumla ve Onayla</strong> ile
            <strong className="font-medium text-text-primary"> Hızlı Onayla</strong> aksiyonlarıyla
            listelenir.
          </EmptyState>
        )}
      </Card>

      <div className="mt-6 grid gap-6">
        <Card className="p-6">
          <SectionTitle>Uyum Dağılımı</SectionTitle>
          {chart.length === 0 ? (
            <p className="py-10 text-center text-sm text-text-secondary">Bugün henüz özet oluşmadı.</p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart} margin={{ top: 8, right: 4, bottom: 0, left: -24 }}>
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#6B6056", fontSize: 12 }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#6B6056", fontSize: 11 }}
                  />
                  <Tooltip
                    cursor={{ fill: "#F4EDE2" }}
                    contentStyle={{ borderRadius: 12, border: "1px solid #EAE0D2", background: "#FDFBF7" }}
                    formatter={(v) => [`%${v}`, "Uyum"]}
                  />
                  <Bar dataKey="pct" radius={[8, 8, 0, 0]} maxBarSize={36}>
                    {chart.map((c) => (
                      <Cell
                        key={c.name}
                        fill={c.pct >= 80 ? "#C5A87C" : c.pct >= 60 ? "#C99A5B" : "#B86B63"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-6 p-4 sm:p-6">
        <SectionTitle
          action={
            <Link to="/clients" className="text-sm text-accent-gold-dark hover:underline">
              Tüm danışanlar
            </Link>
          }
        >
          Danışan Bazlı Günlük Uyum
        </SectionTitle>
        {/* Telefon: tablo yerine dikey kart akışı. */}
        <ul className="space-y-3 md:hidden">
          {isLoading && <li className="h-24 animate-pulse rounded-2xl bg-champagne/60" />}
          {(data?.clients ?? []).map((c) => (
            <li key={c.clientId}>
              <Link
                to={`/clients/${c.clientId}`}
                className="block space-y-3 rounded-2xl border border-hairline bg-bg-surface p-4 transition active:bg-bg-elevated"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={c.fullName} size="sm" src={c.avatarUrl} />
                  <span className="min-w-0 flex-1 truncate font-medium">{c.fullName}</span>
                  <span className="num font-serif text-lg text-accent-gold-dark">
                    {fmtPct(c.day?.adherencePct)}
                  </span>
                </div>
                <ProgressBar
                  value={c.day?.adherencePct}
                  tone={adherenceTone(c.day?.adherencePct)}
                  label="Uyum"
                />
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-text-secondary">
                  <div className="flex justify-between gap-2">
                    <dt>Kalori</dt>
                    <dd className="num text-text-primary">
                      {c.day ? `${fmtInt(c.day.consumedKcal)} kcal` : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Su</dt>
                    <dd className="num text-text-primary">
                      {c.day ? fmtLiters(c.day.waterConsumedMl) : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Uyku</dt>
                    <dd className="text-text-primary">{fmtSleep(c.day?.sleepDurationHours)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Adım</dt>
                    <dd className="num text-text-primary">{c.day ? fmtInt(c.day.steps ?? 0) : "—"}</dd>
                  </div>
                </dl>
              </Link>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-border-soft text-left text-xs uppercase tracking-wider text-text-secondary">
                <th className="py-3 font-medium">Danışan</th>
                <th className="py-3 font-medium">Uyum</th>
                <th className="py-3 font-medium">Kalori</th>
                <th className="py-3 font-medium">Su</th>
                <th className="py-3 font-medium">Uyku</th>
                <th className="py-3 font-medium">Adım</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && <TableRowsSkeleton cols={6} />}
              {(data?.clients ?? []).map((c) => (
                <tr key={c.clientId} className="border-b border-border-soft/60 last:border-0">
                  <td className="py-3.5">
                    <Link
                      to={`/clients/${c.clientId}`}
                      className="flex items-center gap-3 hover:text-accent-gold-dark"
                    >
                      <Avatar name={c.fullName} size="sm" src={c.avatarUrl} />
                      <span className="font-medium">{c.fullName}</span>
                    </Link>
                  </td>
                  <td className="w-56 py-3.5 pr-6">
                    <div className="flex items-center gap-3">
                      <span className="num w-10 font-serif text-lg">{fmtPct(c.day?.adherencePct)}</span>
                      <ProgressBar
                        value={c.day?.adherencePct}
                        tone={adherenceTone(c.day?.adherencePct)}
                        label="Uyum"
                      />
                    </div>
                  </td>
                  <td className="num py-3.5 text-text-secondary">
                    {c.day ? `${fmtInt(c.day.consumedKcal)} / ${fmtInt(c.day.targetKcal)} kcal` : "—"}
                  </td>
                  <td className="num py-3.5 text-text-secondary">
                    {c.day
                      ? `${fmtLiters(c.day.waterConsumedMl)} (${fmtPct(c.day.waterCompletionPct)})`
                      : "—"}
                  </td>
                  <td className="py-3.5 text-text-secondary">{fmtSleep(c.day?.sleepDurationHours)}</td>
                  <td className="num py-3.5 text-text-secondary">
                    {c.day
                      ? `${fmtInt(c.day.steps ?? 0)} / ${fmtInt(c.day.targetSteps || DEFAULT_STEPS_TARGET)}`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!isLoading && (data?.clients.length ?? 0) === 0 && (
            <p className="py-8 text-center text-sm text-text-secondary">Henüz danışanınız yok.</p>
          )}
        </div>
      </Card>
    </>
  );
}
