import { formatAppointmentTr } from "@nutfeat/shared";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { AppointmentForm } from "../components/AppointmentForm";
import { AppointmentRow } from "../components/AppointmentRow";
import { ListRowsSkeleton } from "../components/Skeleton";
import { Button, Card, EmptyState, ErrorNote, PageHeader } from "../components/ui";
import { useApi } from "../lib/auth";

const RANGES = [
  { key: "today", label: "Bugün", days: 1 },
  { key: "week", label: "Bu Hafta", days: 7 },
  { key: "month", label: "30 Gün", days: 30 },
] as const;
type RangeKey = (typeof RANGES)[number]["key"];

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Randevu takvimi: günlük/haftalık yaklaşan randevular, yeni randevu, WhatsApp hatırlatma. */
export function AppointmentsPage() {
  const api = useApi();
  const [range, setRange] = useState<RangeKey>("week");
  const [creating, setCreating] = useState(false);
  const [showClosed, setShowClosed] = useState(false);

  const { from, to } = useMemo(() => {
    const start = startOfToday();
    const days = RANGES.find((r) => r.key === range)!.days;
    const end = new Date(start);
    end.setDate(end.getDate() + days);
    return { from: start.toISOString(), to: new Date(end.getTime() - 1).toISOString() };
  }, [range]);

  const list = useQuery({
    queryKey: ["appointments", from, to],
    queryFn: () => api.appointments({ from, to }),
  });
  const clients = useQuery({ queryKey: ["clients"], queryFn: () => api.listClients(), enabled: creating });

  const visible = (list.data?.items ?? []).filter((a) => showClosed || a.status === "SCHEDULED");
  const groups = useMemo(() => {
    const map = new Map<string, typeof visible>();
    for (const a of visible) {
      const day = formatAppointmentTr(a.scheduledAt).date;
      map.set(day, [...(map.get(day) ?? []), a]);
    }
    return [...map.entries()];
  }, [visible]);
  const scheduledCount = (list.data?.items ?? []).filter((a) => a.status === "SCHEDULED").length;

  return (
    <>
      <PageHeader
        eyebrow="Randevular"
        title="Randevu Takvimi"
        action={
          <Button onClick={() => setCreating((v) => !v)}>
            <Plus className="h-4 w-4" /> Yeni Randevu
          </Button>
        }
      />

      {creating && (
        <div className="mb-6">
          <AppointmentForm clients={clients.data?.items ?? []} onDone={() => setCreating(false)} />
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="grid w-full grid-cols-3 rounded-xl border border-border-soft bg-bg-surface p-1 sm:inline-flex sm:w-auto">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRange(r.key)}
              className={`min-h-11 rounded-lg px-4 py-1.5 text-sm transition lg:min-h-0 ${
                range === r.key
                  ? "bg-champagne font-medium text-text-primary ring-1 ring-hairline"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-secondary">
          <span className="num">{scheduledCount} planlı randevu</span>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 lg:min-h-0">
            <input
              type="checkbox"
              checked={showClosed}
              onChange={(e) => setShowClosed(e.target.checked)}
              className="h-5 w-5 accent-[#9C7A47] lg:h-4 lg:w-4"
            />
            Tamamlanan/iptal edilenleri göster
          </label>
        </div>
      </div>

      <ErrorNote error={list.error} />
      {list.isLoading && <ListRowsSkeleton />}
      {!list.isLoading && groups.length === 0 && (
        <EmptyState icon={<CalendarClock className="h-5 w-5" />} title="Bu aralıkta randevu yok">
          "Yeni Randevu" ile danışanınıza yüz yüze veya online görüşme planlayın; danışanın uygulamasına
          bildirim olarak düşer.
        </EmptyState>
      )}
      <div className="space-y-6">
        {groups.map(([day, items]) => (
          <section key={day}>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent-gold-dark">
              {day}
            </p>
            <Card className="divide-y divide-border-soft">
              {items.map((a) => (
                <AppointmentRow
                  key={a.appointmentId}
                  appointment={a}
                  client={{
                    name: a.clientName,
                    phone: a.clientPhone,
                    avatarUrl: a.clientAvatarUrl,
                    showLink: true,
                  }}
                />
              ))}
            </Card>
          </section>
        ))}
      </div>
    </>
  );
}
