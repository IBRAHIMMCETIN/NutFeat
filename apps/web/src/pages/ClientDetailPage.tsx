import type { DailyTargets } from "@nutfeat/shared";
import { ApiError } from "@nutfeat/shared/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, FlaskConical, PenLine, Scale } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { MealHistory } from "../components/MealHistory";
import { PlanView } from "../components/PlanView";
import { TargetsFields } from "../components/TargetsFields";
import { Avatar, Button, Card, EmptyState, ErrorNote, PageHeader, SectionTitle } from "../components/ui";
import { useApi } from "../lib/auth";
import { fmtDateLong } from "../lib/format";

export function ClientDetailPage() {
  const { clientId = "" } = useParams();
  const api = useApi();
  const qc = useQueryClient();
  const client = useQuery({ queryKey: ["client", clientId], queryFn: () => api.getClient(clientId) });
  const plan = useQuery({
    queryKey: ["plan", clientId],
    queryFn: () => api.activeDietPlan(clientId),
    retry: (count, err) => !(err instanceof ApiError && err.status === 404) && count < 1,
  });
  const [targets, setTargets] = useState<DailyTargets | null>(null);

  useEffect(() => {
    if (client.data) setTargets(client.data.targets);
  }, [client.data]);

  const save = useMutation({
    mutationFn: (t: DailyTargets) => api.updateTargets(clientId, t),
    onSuccess: (updated) => {
      qc.setQueryData(["client", clientId], updated);
      void qc.invalidateQueries({ queryKey: ["clients"] });
    },
  });

  const noPlan = plan.error instanceof ApiError && plan.error.status === 404;
  const c = client.data;

  return (
    <>
      <PageHeader
        eyebrow="Danışan Profili"
        title={
          c ? (
            <span className="flex items-center gap-4">
              <Avatar name={c.fullName} size="lg" /> {c.fullName}
              <span className="font-sans text-xl text-text-secondary">— Danışan Takibi</span>
            </span>
          ) : (
            "Danışan"
          )
        }
        action={
          <Link
            to={`/clients/${clientId}/diet-plan/new`}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-gold-dark px-4 py-2.5 text-sm font-medium text-white shadow-soft transition hover:bg-[#8a6b3d]"
          >
            <PenLine className="h-4 w-4" /> Yeni Diyet Planı Yaz
          </Link>
        }
      />
      <ErrorNote error={client.error} />

      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <div className="space-y-6">
          <Card className="space-y-4 p-6">
            <SectionTitle
              action={
                <Button
                  variant="secondary"
                  loading={save.isPending}
                  disabled={!targets}
                  onClick={() => targets && save.mutate(targets)}
                >
                  Hedefleri Kaydet
                </Button>
              }
            >
              Günlük Hedefler
            </SectionTitle>
            {targets && <TargetsFields value={targets} onChange={setTargets} />}
            {save.isSuccess && <p className="text-sm text-status-success">Hedefler güncellendi.</p>}
            <ErrorNote error={save.error} />
          </Card>
          {c && (
            <Card className="p-6 text-sm">
              <SectionTitle>İletişim</SectionTitle>
              <dl className="grid grid-cols-[120px_1fr] gap-y-2 text-text-secondary">
                <dt>E-posta</dt>
                <dd className="text-text-primary">{c.email}</dd>
                <dt>Telefon</dt>
                <dd className="text-text-primary">{c.phone ?? "—"}</dd>
                <dt>KVKK onayı</dt>
                <dd className="text-text-primary">{c.kvkkAcceptedAt ? "Onaylandı" : "Bekleniyor"}</dd>
              </dl>
            </Card>
          )}
          <div className="grid grid-cols-2 gap-4">
            <Card className="p-5">
              <Scale className="mb-2 h-5 w-5 text-accent-gold" />
              <p className="font-serif text-lg">Tanita Ölçümleri</p>
              <p className="mt-1 text-xs text-text-secondary">Faz 3'te ölçüm girişi ve grafikler.</p>
            </Card>
            <Card className="p-5">
              <FlaskConical className="mb-2 h-5 w-5 text-accent-gold" />
              <p className="font-serif text-lg">Tahlil & Takviye</p>
              <p className="mt-1 text-xs text-text-secondary">Faz 3'te tahlil arşivi ve takviye takibi.</p>
            </Card>
          </div>
        </div>

        <Card className="p-6">
          <SectionTitle
            action={
              plan.data ? (
                <Link
                  to={`/clients/${clientId}/diet-plan/edit`}
                  className="inline-flex items-center gap-2 rounded-xl border border-champagne-gold/50 bg-offwhite px-3.5 py-2 text-sm text-champagne-gold transition hover:bg-champagne"
                >
                  <PenLine className="h-4 w-4" /> Planı Düzenle
                </Link>
              ) : undefined
            }
          >
            Aktif Diyet Planı
          </SectionTitle>
          {plan.data && (
            <>
              <div className="mb-4">
                <p className="font-serif text-2xl text-text-primary">{plan.data.title}</p>
                <p className="text-sm text-text-secondary">
                  {fmtDateLong(plan.data.startDate)} tarihinden itibaren · {plan.data.dailyTargets.kcal} kcal
                  / gün
                </p>
              </div>
              <PlanView plan={plan.data} />
            </>
          )}
          {noPlan && (
            <EmptyState icon={<CalendarDays className="h-5 w-5" />} title="Henüz aktif diyet planı yok">
              Öğün saatleri ve öğün kalori hedefleriyle ilk planı yazdığınızda danışanın mobil ekranına anında
              düşer.
            </EmptyState>
          )}
          {!noPlan && <ErrorNote error={plan.error} />}
        </Card>
      </div>

      <MealHistory clientId={clientId} />
    </>
  );
}
