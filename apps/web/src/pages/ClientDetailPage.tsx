import { DEFAULT_STEPS_TARGET, planDisplayTitle, type DailyTargets } from "@nutfeat/shared";
import { ApiError } from "@nutfeat/shared/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, PenLine } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ClientLabs } from "../components/ClientLabs";
import { ClientMessages } from "../components/ClientMessages";
import { ClientProgressPhotos } from "../components/ClientProgressPhotos";
import { DietaryProfileCard } from "../components/DietaryInfo";
import { ClinicalSummaryCard, DemographicsCard } from "../components/ClinicalProfile";
import { MealHistory } from "../components/MealHistory";
import { NextAppointmentCard } from "../components/NextAppointmentCard";
import { PlanPdfButton } from "../components/PlanPdfButton";
import { ShoppingListPanel } from "../components/ShoppingListPanel";
import { MeasurementsPanel } from "../components/MeasurementsPanel";
import { WeeklyWellness } from "../components/WeeklyWellness";
import { PlanView } from "../components/PlanView";
import { TargetsFields } from "../components/TargetsFields";
import { Avatar, Button, Card, EmptyState, ErrorNote, PageHeader, SectionTitle } from "../components/ui";
import { useApi } from "../lib/auth";
import { fmtDateLong } from "../lib/format";

const consentLabel = (status: string | undefined, legacy: boolean) =>
  status === "GRANTED"
    ? "Açık rıza verildi"
    : status === "WITHDRAWN"
      ? "Geri çekildi"
      : legacy
        ? "Onaylandı"
        : "Verilmedi";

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
    // Adım hedefi kaydedilmemişse varsayılan 8000 gerçek değer olarak yüklenir ve "Hedefleri Kaydet" ile yazılır.
    if (client.data)
      setTargets({ ...client.data.targets, steps: client.data.targets.steps ?? DEFAULT_STEPS_TARGET });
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
            <span className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
              <Avatar name={c.fullName} size="lg" src={c.avatarUrl} /> {c.fullName}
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

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_1.2fr]">
        <div className="min-w-0 space-y-6">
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
            {targets && <TargetsFields value={targets} onChange={setTargets} withSteps />}
            {save.isSuccess && <p className="text-sm text-status-success">Hedefler güncellendi.</p>}
            <ErrorNote error={save.error} />
          </Card>
          {c && <NextAppointmentCard clientId={clientId} clientName={c.fullName} phone={c.phone ?? null} />}
          {c && <ClientMessages clientId={clientId} clientName={c.fullName} />}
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
                <dt>Sağlık verisi rızası</dt>
                <dd className="text-text-primary">
                  {consentLabel(c.consents?.HEALTH_DATA_EXPLICIT?.status, !!c.kvkkAcceptedAt)}
                </dd>
                <dt>Fotoğraf rızası</dt>
                <dd className="text-text-primary">
                  {consentLabel(c.consents?.PROGRESS_PHOTOS_EXPLICIT?.status, false)}
                </dd>
              </dl>
            </Card>
          )}
          <WeeklyWellness clientId={clientId} />
          {c && <DietaryProfileCard client={c} />}
        </div>

        <div className="min-w-0 space-y-6">
          <ClinicalSummaryCard clientId={clientId} />
          <Card className="p-6">
            <SectionTitle
              action={
                plan.data ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {c && <PlanPdfButton clientId={clientId} clientName={c.fullName} plan={plan.data} />}
                    <Link
                      to={`/clients/${clientId}/diet-plan/edit`}
                      className="inline-flex items-center gap-2 rounded-xl border border-champagne-gold/50 bg-offwhite px-3.5 py-2 text-sm text-champagne-gold transition hover:bg-champagne"
                    >
                      <PenLine className="h-4 w-4" /> Planı Düzenle
                    </Link>
                  </div>
                ) : undefined
              }
            >
              Aktif Diyet Planı
            </SectionTitle>
            {plan.data && (
              <>
                <div className="mb-4">
                  <p className="font-serif text-2xl text-text-primary">
                    {c ? planDisplayTitle(plan.data.title, c.fullName) : plan.data.title}
                  </p>
                  <p className="text-sm text-text-secondary">
                    {fmtDateLong(plan.data.startDate)} tarihinden itibaren · {plan.data.dailyTargets.kcal}{" "}
                    kcal / gün
                  </p>
                </div>
                <PlanView plan={plan.data} />
              </>
            )}
            {noPlan && (
              <EmptyState icon={<CalendarDays className="h-5 w-5" />} title="Henüz aktif diyet planı yok">
                Öğün saatleri ve öğün kalori hedefleriyle ilk planı yazdığınızda danışanın mobil ekranına
                anında düşer.
              </EmptyState>
            )}
            {!noPlan && <ErrorNote error={plan.error} />}
          </Card>
          {/* Sağ sütun: Klinik İhtiyaç Özeti → Aktif Diyet Planı → Ölçümler → Demografik Bilgiler. */}
          <MeasurementsPanel clientId={clientId} />
          {c && <DemographicsCard client={c} />}
        </div>
      </div>

      {plan.data && c && (
        <div className="mt-6">
          <ShoppingListPanel plan={plan.data} clientName={c.fullName} />
        </div>
      )}
      {c && (
        <div className="mt-6">
          <ClientProgressPhotos clientId={clientId} clientName={c.fullName} />
        </div>
      )}
      <div className="mt-6">
        <ClientLabs clientId={clientId} />
      </div>

      <MealHistory clientId={clientId} />
    </>
  );
}
