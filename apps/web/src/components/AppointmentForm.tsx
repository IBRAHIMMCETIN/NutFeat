import {
  DEFAULT_APPOINTMENT_MINUTES,
  type Appointment,
  type AppointmentType,
  type UpdateAppointmentInput,
} from "@nutfeat/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useApi } from "../lib/auth";
import { fromLocalInput, toLocalInput } from "../lib/appointments";
import { useToast } from "./Toast";
import { Button, ErrorNote, Field } from "./ui";

const DURATIONS = [15, 30, 45, 60, 90];

/** Yarın 10:00 (tarayıcı saati) — yeni randevu için makul başlangıç değeri. */
function defaultStart(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  return toLocalInput(d.toISOString());
}

/**
 * Randevu oluşturma / düzenleme formu. `clientId` verilirse danışan sabittir (Danışan Profili),
 * verilmezse `clients` listesinden seçilir (Randevular sayfası).
 */
export function AppointmentForm({
  clientId: fixedClientId,
  clients,
  initial,
  onDone,
}: {
  clientId?: string;
  clients?: { clientId: string; fullName: string }[];
  initial?: Appointment;
  onDone: () => void;
}) {
  const api = useApi();
  const qc = useQueryClient();
  const toast = useToast();
  const [clientId, setClientId] = useState(initial?.clientId ?? fixedClientId ?? "");
  const [when, setWhen] = useState(initial ? toLocalInput(initial.scheduledAt) : defaultStart());
  const [duration, setDuration] = useState(initial?.durationMinutes ?? DEFAULT_APPOINTMENT_MINUTES);
  const [type, setType] = useState<AppointmentType>(initial?.type ?? "IN_PERSON");
  const [meetingUrl, setMeetingUrl] = useState(initial?.meetingUrl ?? "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");

  const save = useMutation({
    mutationFn: async () => {
      const scheduledAt = fromLocalInput(when);
      if (initial) {
        const patch: UpdateAppointmentInput = {
          scheduledAt,
          durationMinutes: duration,
          type,
          meetingUrl: type === "ONLINE" && meetingUrl.trim() ? meetingUrl.trim() : null,
          location: type === "IN_PERSON" && location.trim() ? location.trim() : null,
          notes: notes.trim() ? notes.trim() : null,
        };
        return api.updateAppointment(initial.clientId, initial.appointmentId, patch);
      }
      return api.createAppointment(clientId, {
        scheduledAt,
        durationMinutes: duration,
        type,
        ...(type === "ONLINE" && meetingUrl.trim() ? { meetingUrl: meetingUrl.trim() } : {}),
        ...(type === "IN_PERSON" && location.trim() ? { location: location.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
    },
    onSuccess: (a) => {
      void qc.invalidateQueries({ queryKey: ["appointments"] });
      void qc.invalidateQueries({ queryKey: ["client-appointments", a.clientId] });
      toast.show(
        "success",
        initial ? "Randevu güncellendi." : "Randevu oluşturuldu; danışan bilgilendirildi.",
      );
      onDone();
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!clientId || !when) return;
    save.mutate();
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border-soft bg-bg-canvas/70 p-5">
      <div className="grid gap-4 md:grid-cols-2">
        {!fixedClientId && !initial && (
          <Field label="Danışan">
            <select className="input" required value={clientId} onChange={(e) => setClientId(e.target.value)}>
              <option value="">Danışan seçin…</option>
              {(clients ?? []).map((c) => (
                <option key={c.clientId} value={c.clientId}>
                  {c.fullName}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Tarih & saat">
          <input
            className="input"
            type="datetime-local"
            required
            value={when}
            onChange={(e) => setWhen(e.target.value)}
          />
        </Field>
        <Field label="Süre">
          <select className="input" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
            {[...new Set([...DURATIONS, duration])]
              .sort((a, b) => a - b)
              .map((m) => (
                <option key={m} value={m}>
                  {m} dakika
                </option>
              ))}
          </select>
        </Field>
        <Field label="Görüşme türü">
          <div className="flex gap-2">
            {(["IN_PERSON", "ONLINE"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`flex-1 rounded-xl border px-3 py-2.5 text-sm transition ${
                  type === t
                    ? "border-accent-gold bg-champagne font-medium text-text-primary"
                    : "border-border-soft bg-bg-surface text-text-secondary hover:bg-bg-elevated"
                }`}
              >
                {t === "IN_PERSON" ? "Yüz yüze" : "Online"}
              </button>
            ))}
          </div>
        </Field>
        {type === "ONLINE" ? (
          <Field label="Online görüşme linki" hint="Zoom, Google Meet vb. (https://…)">
            <input
              className="input"
              type="url"
              placeholder="https://meet.google.com/…"
              value={meetingUrl}
              onChange={(e) => setMeetingUrl(e.target.value)}
            />
          </Field>
        ) : (
          <Field label="Klinik adresi">
            <input
              className="input"
              placeholder="ör. Bağdat Cad. No:12, Kadıköy"
              maxLength={300}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </Field>
        )}
      </div>
      <Field label="Not" hint="Danışan da görür (ör. tahlil sonuçlarını getirin).">
        <textarea
          className="input min-h-20"
          maxLength={1000}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </Field>
      <ErrorNote error={save.error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          Vazgeç
        </Button>
        <Button type="submit" loading={save.isPending} disabled={!clientId}>
          {initial ? "Kaydet" : "Randevu Oluştur"}
        </Button>
      </div>
    </form>
  );
}
