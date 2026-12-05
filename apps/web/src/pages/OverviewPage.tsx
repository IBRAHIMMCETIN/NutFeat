import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck, HeartPulse, Sparkles, Users } from "lucide-react";
import { Link } from "react-router";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { KpiCard } from "../components/KpiCard";
import { Avatar, Card, EmptyState, ErrorNote, PageHeader, ProgressBar, SectionTitle } from "../components/ui";
import { useApi, useAuth } from "../lib/auth";
import { adherenceTone, fmtDateLong, fmtInt, fmtLiters, fmtPct, fmtSleep } from "../lib/format";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Günaydın";
  if (h < 18) return "İyi günler";
  return "İyi akşamlar";
}

export function OverviewPage() {
  const api = useApi();
  const { state } = useAuth();
  const { data, error, isLoading } = useQuery({ queryKey: ["dashboard"], queryFn: () => api.dashboard() });
  const name = state.status === "signedIn" ? state.user.name.split(" ").slice(0, 2).join(" ") : "";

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
            isLoading ? "—" : `${fmtInt(data?.pendingMealsCount ?? 0)}${data?.pendingMealsCapped ? "+" : ""}`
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

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card className="p-6">
          <SectionTitle>Bugünkü Öğün İncelemeleri</SectionTitle>
          <EmptyState icon={<Sparkles className="h-5 w-5" />} title="İnceleme kuyruğu hazırlanıyor">
            Danışanlarınız mobil uygulamadan öğün fotoğrafı ve gramaj girdiğinde öğünler burada
            <strong className="font-medium text-text-primary"> Yorumla ve Onayla</strong> ile
            <strong className="font-medium text-text-primary"> Hızlı Onayla</strong> aksiyonlarıyla
            listelenecek.
          </EmptyState>
        </Card>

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

      <Card className="mt-6 p-6">
        <SectionTitle
          action={
            <Link to="/clients" className="text-sm text-accent-gold-dark hover:underline">
              Tüm danışanlar
            </Link>
          }
        >
          Danışan Bazlı Günlük Uyum
        </SectionTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border-soft text-left text-xs uppercase tracking-wider text-text-secondary">
                <th className="py-3 font-medium">Danışan</th>
                <th className="py-3 font-medium">Uyum</th>
                <th className="py-3 font-medium">Kalori</th>
                <th className="py-3 font-medium">Su</th>
                <th className="py-3 font-medium">Uyku</th>
              </tr>
            </thead>
            <tbody>
              {(data?.clients ?? []).map((c) => (
                <tr key={c.clientId} className="border-b border-border-soft/60 last:border-0">
                  <td className="py-3.5">
                    <Link
                      to={`/clients/${c.clientId}`}
                      className="flex items-center gap-3 hover:text-accent-gold-dark"
                    >
                      <Avatar name={c.fullName} size="sm" />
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
