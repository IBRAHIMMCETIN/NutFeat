import { useQuery } from "@tanstack/react-query";
import { CalendarClock, Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useApi } from "../lib/auth";
import { AppointmentForm } from "./AppointmentForm";
import { AppointmentRow } from "./AppointmentRow";
import { Button, Card, ErrorNote, SectionTitle } from "./ui";

/** Danışan Profili: yaklaşan sonraki randevu + hızlı randevu oluşturma. */
export function NextAppointmentCard({
  clientId,
  clientName,
  phone,
}: {
  clientId: string;
  clientName: string;
  phone: string | null;
}) {
  const api = useApi();
  const [creating, setCreating] = useState(false);
  const q = useQuery({
    queryKey: ["client-appointments", clientId],
    queryFn: () => api.clientAppointments(clientId),
  });
  const next = q.data?.next ?? null;

  return (
    <Card className="p-6">
      <SectionTitle
        action={
          <div className="flex items-center gap-3">
            <Link to="/appointments" className="text-xs text-champagne-gold hover:underline">
              Takvim
            </Link>
            <Button variant="secondary" onClick={() => setCreating((v) => !v)}>
              <Plus className="h-4 w-4" /> Randevu
            </Button>
          </div>
        }
      >
        <span className="flex items-center gap-2">
          <CalendarClock className="h-5 w-5 text-accent-gold" strokeWidth={1.6} /> Sonraki Randevu
        </span>
      </SectionTitle>
      <ErrorNote error={q.error} />
      {creating && (
        <div className="mb-4">
          <AppointmentForm clientId={clientId} onDone={() => setCreating(false)} />
        </div>
      )}
      {next ? (
        <div className="-mx-5 rounded-2xl">
          <AppointmentRow appointment={next} client={{ name: clientName, phone }} />
        </div>
      ) : (
        !q.isLoading && <p className="text-sm text-text-secondary">Planlanmış yaklaşan randevu yok.</p>
      )}
    </Card>
  );
}
