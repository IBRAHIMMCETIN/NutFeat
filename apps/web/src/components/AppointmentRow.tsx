import {
  APPOINTMENT_STATUS_LABELS_TR,
  APPOINTMENT_TYPE_LABELS_TR,
  formatAppointmentTr,
  type Appointment,
  type AppointmentStatus,
} from "@nutfeat/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Link2, MapPin, MessageCircle, PenLine, Video, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { whatsAppLink } from "../lib/appointments";
import { useApi } from "../lib/auth";
import { useBranding } from "../lib/branding";
import { AppointmentForm } from "./AppointmentForm";
import { useToast } from "./Toast";
import { Avatar, Button } from "./ui";

const STATUS_TONE: Record<AppointmentStatus, string> = {
  SCHEDULED: "bg-champagne text-accent-gold-dark",
  COMPLETED: "bg-status-success/15 text-status-success",
  CANCELLED: "bg-status-danger/10 text-status-danger",
};

/** Tek randevu satırı: saat, danışan, tür, durum + WhatsApp hatırlatma, düzenle, tamamlandı/iptal. */
export function AppointmentRow({
  appointment: a,
  client,
  stacked = false,
}: {
  appointment: Appointment;
  /** Dar kartlar (Danışan Profili) için dikey yerleşim: üst bilgi, tam genişlik not, alt aksiyon barı. */
  stacked?: boolean;
  /** Danışan adı/telefonu; verilirse satırda danışan bağlantısı gösterilir. */
  client: { name: string; phone: string | null; avatarUrl?: string | null; showLink?: boolean };
}) {
  const api = useApi();
  const qc = useQueryClient();
  const toast = useToast();
  const branding = useBranding();
  const [editing, setEditing] = useState(false);
  const { shortDate, time } = formatAppointmentTr(a.scheduledAt);
  const end = formatAppointmentTr(
    new Date(new Date(a.scheduledAt).getTime() + a.durationMinutes * 60_000).toISOString(),
  ).time;

  const setStatus = useMutation({
    mutationFn: (status: AppointmentStatus) => api.updateAppointment(a.clientId, a.appointmentId, { status }),
    onSuccess: (_, status) => {
      void qc.invalidateQueries({ queryKey: ["appointments"] });
      void qc.invalidateQueries({ queryKey: ["client-appointments", a.clientId] });
      toast.show(
        "success",
        status === "CANCELLED" ? "Randevu iptal edildi." : "Randevu tamamlandı olarak işaretlendi.",
      );
    },
    onError: (err) => toast.show("error", err instanceof Error ? err.message : "İşlem başarısız oldu."),
  });

  if (editing) return <AppointmentForm initial={a} onDone={() => setEditing(false)} />;

  const active = a.status === "SCHEDULED";

  const badges = (
    <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
      <span className="inline-flex items-center gap-1 rounded-full bg-bg-elevated px-2 py-0.5 text-accent-gold-dark">
        {a.type === "ONLINE" ? <Video className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
        {APPOINTMENT_TYPE_LABELS_TR[a.type]}
      </span>
      <span className={`rounded-full px-2 py-0.5 ${STATUS_TONE[a.status]}`}>
        {APPOINTMENT_STATUS_LABELS_TR[a.status]}
      </span>
      {a.meetingUrl && (
        <a
          href={a.meetingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-champagne-gold hover:underline"
        >
          <Link2 className="h-3 w-3" /> Görüşme linki
        </a>
      )}
      {a.location && <span className="min-w-0 max-w-full truncate">{a.location}</span>}
    </div>
  );

  const actions = active && (
    <div className="flex flex-wrap items-center gap-1.5">
      <a
        href={whatsAppLink(a, { name: client.name, phone: client.phone }, branding)}
        target="_blank"
        rel="noopener noreferrer"
        title={
          client.phone
            ? "WhatsApp hatırlatma mesajı gönder"
            : "Telefon kayıtlı değil — WhatsApp'ta kişi seçin"
        }
        className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#25D366]/15 px-3 py-2 text-sm lg:min-h-0 font-medium text-[#128C7E] transition hover:bg-[#25D366]/25"
      >
        <MessageCircle className="h-4 w-4" /> WhatsApp Hatırlatma
      </a>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          onClick={() => setEditing(true)}
          aria-label="Düzenle"
          title="Tarih/saat düzenle"
        >
          <PenLine className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          onClick={() => setStatus.mutate("COMPLETED")}
          disabled={setStatus.isPending}
          title="Tamamlandı olarak işaretle"
          aria-label="Tamamlandı"
        >
          <Check className="h-4 w-4 text-status-success" />
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            if (window.confirm("Randevu iptal edilsin mi? Danışana bildirim gider."))
              setStatus.mutate("CANCELLED");
          }}
          disabled={setStatus.isPending}
          title="İptal et"
          aria-label="İptal et"
        >
          <X className="h-4 w-4 text-status-danger" />
        </Button>
      </div>
    </div>
  );

  if (stacked) {
    // Danışan Profili kartı: üstte tarih/saat + başlık + rozetler, altta ayrı aksiyon barı ve tam genişlik not.
    return (
      <div className={`space-y-3 ${active ? "" : "opacity-70"}`}>
        <div className="flex items-start gap-4">
          <div className="shrink-0 rounded-xl bg-bg-elevated px-3 py-2 text-center">
            <p className="num font-serif text-xl leading-tight text-text-primary">{time}</p>
            <p className="num text-[11px] text-text-secondary">{shortDate}</p>
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="font-medium text-text-primary">
              {a.durationMinutes} dakikalık görüşme
              <span className="num ml-1.5 text-xs font-normal text-text-secondary">
                {time} – {end}
              </span>
            </p>
            {badges}
          </div>
        </div>
        {a.notes && (
          <p className="whitespace-pre-wrap break-words rounded-xl bg-bg-surface px-3.5 py-2.5 text-sm text-text-secondary ring-1 ring-border-soft">
            {a.notes}
          </p>
        )}
        {actions && <div className="border-t border-border-soft pt-3">{actions}</div>}
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-4 px-5 py-4 ${active ? "" : "opacity-70"}`}>
      <div className="w-24 shrink-0">
        <p className="num font-serif text-xl text-text-primary">{time}</p>
        <p className="num text-xs text-text-secondary">
          {shortDate} · {end}
        </p>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {client.showLink && <Avatar name={client.name} size="sm" src={client.avatarUrl} />}
        <div className="min-w-0">
          {client.showLink ? (
            <Link
              to={`/clients/${a.clientId}`}
              className="font-medium text-text-primary hover:text-accent-gold-dark"
            >
              {client.name}
            </Link>
          ) : (
            <p className="font-medium text-text-primary">{a.durationMinutes} dakikalık görüşme</p>
          )}
          <div className="mt-0.5">{badges}</div>
          {a.notes && <p className="mt-1 break-words text-xs italic text-text-secondary">{a.notes}</p>}
        </div>
      </div>
      {actions}
    </div>
  );
}
