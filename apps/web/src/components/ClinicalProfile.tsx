import {
  ACTIVITY_LEVELS,
  ACTIVITY_LEVEL_LABELS_TR,
  GENDER_LABELS_TR,
  NUTRITION_GOALS,
  NUTRITION_GOAL_LABELS_TR,
  ageFromBirthDate,
  isoDateInTimeZone,
  type ActivityLevel,
  type ClinicalMissingField,
  type ClinicalNutritionTargets,
  type Gender,
  type NutritionGoal,
  type UpdateClientProfileInput,
} from "@nutfeat/shared";
import type { ClientDetail, ClinicalTargetsResponse } from "@nutfeat/shared/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, PenLine, Sparkles } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useApi } from "../lib/auth";
import { fmt1, fmtDateLong, fmtInt } from "../lib/format";
import { Button, Card, ErrorNote, Field, SectionTitle } from "./ui";

export const FORMULA_LABELS: Record<ClinicalNutritionTargets["formula"], string> = {
  KATCH_MCARDLE: "Katch-McArdle",
  MIFFLIN_ST_JEOR: "Mifflin-St Jeor",
};

export const MISSING_LABELS: Record<ClinicalMissingField, string> = {
  weightKg: "güncel kilo ölçümü",
  gender: "cinsiyet",
  birthDate: "doğum tarihi",
  heightCm: "boy",
  activityLevel: "aktivite düzeyi",
  goal: "beslenme hedefi",
};

/** Danışanın klinik ihtiyaç hesabı (profil + güncel Tanita/kilo). */
export function useClinicalTargets(clientId: string) {
  const api = useApi();
  return useQuery({
    queryKey: ["clinical", clientId],
    queryFn: () => api.clinicalTargets(clientId),
    enabled: !!clientId,
  });
}

/** Danışanın demografik & hedef bilgileri: görüntüleme + düzenleme. */
export function DemographicsCard({ client }: { client: ClientDetail }) {
  const api = useApi();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => formOf(client));
  useEffect(() => {
    if (!editing) setForm(formOf(client));
  }, [client, editing]);

  const save = useMutation({
    mutationFn: (input: UpdateClientProfileInput) => api.updateClientProfile(client.clientId, input),
    onSuccess: (updated) => {
      qc.setQueryData(["client", client.clientId], updated);
      void qc.invalidateQueries({ queryKey: ["clinical", client.clientId] });
      void qc.invalidateQueries({ queryKey: ["clients"] });
      setEditing(false);
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    save.mutate({
      gender: form.gender || null,
      birthDate: form.birthDate || null,
      heightCm: form.heightCm === "" ? null : Number(form.heightCm),
      activityLevel: form.activityLevel || null,
      goal: form.goal || null,
    });
  }

  const today = isoDateInTimeZone(new Date());
  const age = client.birthDate ? ageFromBirthDate(client.birthDate, today) : null;

  return (
    <Card className="p-6">
      <SectionTitle
        action={
          !editing && (
            <Button variant="ghost" onClick={() => setEditing(true)}>
              <PenLine className="h-4 w-4" /> Düzenle
            </Button>
          )
        }
      >
        Demografik Bilgiler & Hedef
      </SectionTitle>
      {editing ? (
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Cinsiyet">
              <select
                className="input"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as Gender | "" })}
              >
                <option value="">Seçilmedi</option>
                <option value="FEMALE">{GENDER_LABELS_TR.FEMALE}</option>
                <option value="MALE">{GENDER_LABELS_TR.MALE}</option>
              </select>
            </Field>
            <Field label="Doğum tarihi">
              <input
                className="input"
                type="date"
                max={today}
                value={form.birthDate}
                onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
              />
            </Field>
            <Field label="Boy (cm)">
              <input
                className="input num"
                type="number"
                min={80}
                max={250}
                step={0.5}
                value={form.heightCm}
                onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
              />
            </Field>
            <Field label="Beslenme hedefi">
              <select
                className="input"
                value={form.goal}
                onChange={(e) => setForm({ ...form, goal: e.target.value as NutritionGoal | "" })}
              >
                <option value="">Seçilmedi</option>
                {NUTRITION_GOALS.map((g) => (
                  <option key={g} value={g}>
                    {NUTRITION_GOAL_LABELS_TR[g]}
                  </option>
                ))}
              </select>
            </Field>
            <div className="col-span-2">
              <Field label="Günlük aktivite düzeyi">
                <select
                  className="input"
                  value={form.activityLevel}
                  onChange={(e) => setForm({ ...form, activityLevel: e.target.value as ActivityLevel | "" })}
                >
                  <option value="">Seçilmedi</option>
                  {ACTIVITY_LEVELS.map((a) => (
                    <option key={a} value={a}>
                      {ACTIVITY_LEVEL_LABELS_TR[a]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </div>
          <ErrorNote error={save.error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
              Vazgeç
            </Button>
            <Button type="submit" loading={save.isPending}>
              Kaydet
            </Button>
          </div>
        </form>
      ) : (
        <dl className="grid grid-cols-[140px_1fr] gap-y-2 text-sm text-text-secondary">
          <dt>Yaş</dt>
          <dd className="num text-text-primary">
            {age !== null ? `${age} (${fmtDateLong(client.birthDate!)})` : "—"}
          </dd>
          <dt>Cinsiyet</dt>
          <dd className="text-text-primary">{client.gender ? GENDER_LABELS_TR[client.gender] : "—"}</dd>
          <dt>Boy</dt>
          <dd className="num text-text-primary">{client.heightCm ? `${fmt1(client.heightCm)} cm` : "—"}</dd>
          <dt>Aktivite</dt>
          <dd className="text-text-primary">
            {client.activityLevel ? ACTIVITY_LEVEL_LABELS_TR[client.activityLevel] : "—"}
          </dd>
          <dt>Hedef</dt>
          <dd className="text-text-primary">{client.goal ? NUTRITION_GOAL_LABELS_TR[client.goal] : "—"}</dd>
        </dl>
      )}
    </Card>
  );
}

function formOf(c: ClientDetail) {
  return {
    gender: (c.gender === "OTHER" ? "" : (c.gender ?? "")) as Gender | "",
    birthDate: c.birthDate ?? "",
    heightCm: c.heightCm !== undefined ? String(c.heightCm) : "",
    activityLevel: (c.activityLevel ?? "") as ActivityLevel | "",
    goal: (c.goal ?? "") as NutritionGoal | "",
  };
}

function Stat({
  label,
  value,
  unit,
  strong,
}: {
  label: string;
  value: number;
  unit: string;
  strong?: boolean;
}) {
  return (
    <div className={`rounded-xl px-4 py-3 ${strong ? "bg-accent-gold/15" : "bg-bg-elevated"}`}>
      <p className="text-xs text-text-secondary">{label}</p>
      <p className={`num font-serif leading-tight text-text-primary ${strong ? "text-3xl" : "text-2xl"}`}>
        {fmtInt(value)} <span className="font-sans text-xs text-text-secondary">{unit}</span>
      </p>
    </div>
  );
}

export function FormulaBadge({ formula }: { formula: ClinicalNutritionTargets["formula"] }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-accent-gold/50 bg-bg-surface px-2.5 py-0.5 text-xs text-accent-gold-dark">
      <Activity className="h-3 w-3" /> {FORMULA_LABELS[formula]}
    </span>
  );
}

export function MissingNote({ missing }: { missing: ClinicalMissingField[] }) {
  return (
    <p className="rounded-xl bg-status-warning/10 px-4 py-3 text-sm text-status-warning">
      Klinik öneri için eksik: {missing.map((m) => MISSING_LABELS[m]).join(", ")}.
    </p>
  );
}

function SourceLine({ data }: { data: ClinicalTargetsResponse }) {
  const m = data.measurement;
  if (!m) return null;
  const parts: ReactNode[] = [`${fmt1(m.weightKg)} kg (${fmtDateLong(m.measuredAt)})`];
  if (data.result.ok && data.result.targets.leanBodyMassKg !== null) {
    parts.push(` · yağsız kütle ${fmt1(data.result.targets.leanBodyMassKg)} kg`);
    if (m.bodyFatPct != null) parts.push(` · yağ %${fmt1(m.bodyFatPct)}`);
  }
  return <p className="text-xs text-text-secondary">Kaynak ölçüm: {parts}</p>;
}

/** Klinik İhtiyaç Özeti: BMR, TDEE, önerilen kalori ve P/K/Y gramları + formül etiketi. */
export function ClinicalSummaryCard({ clientId }: { clientId: string }) {
  const clinical = useClinicalTargets(clientId);
  const data = clinical.data;
  return (
    <Card className="space-y-4 p-6">
      <SectionTitle
        action={data?.result.ok ? <FormulaBadge formula={data.result.targets.formula} /> : undefined}
      >
        Klinik İhtiyaç Özeti
      </SectionTitle>
      <ErrorNote error={clinical.error} />
      {clinical.isLoading && <p className="text-sm text-text-secondary">Hesaplanıyor…</p>}
      {data && !data.result.ok && <MissingNote missing={data.result.missing} />}
      {data?.result.ok && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="BMR" value={data.result.targets.bmrKcal} unit="kcal" />
            <Stat label="TDEE" value={data.result.targets.tdeeKcal} unit="kcal" />
            <Stat label="Önerilen" value={data.result.targets.targetKcal} unit="kcal" strong />
            <Stat label="Protein" value={data.result.targets.proteinG} unit="g" />
            <Stat label="Karbonhidrat" value={data.result.targets.carbsG} unit="g" />
            <Stat label="Yağ" value={data.result.targets.fatG} unit="g" />
          </div>
          <SourceLine data={data} />
          {data.result.targets.bmrFloorApplied && (
            <p className="text-xs text-status-warning">
              Güvenlik sınırı: önerilen kalori BMR'nin altına indirilmedi.
            </p>
          )}
        </>
      )}
    </Card>
  );
}

/** Diyet planı editöründe "Klinik Hedef Önerisi" bandı + "Hedefleri Plana Uygula". */
export function ClinicalTargetBand({
  clientId,
  onApply,
}: {
  clientId: string;
  onApply: (t: ClinicalNutritionTargets) => void;
}) {
  const clinical = useClinicalTargets(clientId);
  const [applied, setApplied] = useState(false);
  const data = clinical.data;
  if (!data) return null;
  return (
    <div className="rounded-2xl border border-accent-gold/60 bg-gradient-to-r from-bg-elevated to-bg-surface px-6 py-5 shadow-soft">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-accent-gold-dark" />
          <p className="font-serif text-lg text-text-primary">Klinik Hedef Önerisi</p>
          {data.result.ok && <FormulaBadge formula={data.result.targets.formula} />}
        </div>
        {data.result.ok ? (
          <>
            <p className="num text-sm text-text-secondary">
              <span className="font-serif text-2xl text-text-primary">
                {fmtInt(data.result.targets.targetKcal)}
              </span>{" "}
              kcal · Protein <strong className="text-text-primary">{data.result.targets.proteinG} g</strong> ·
              Karbonhidrat <strong className="text-text-primary">{data.result.targets.carbsG} g</strong> · Yağ{" "}
              <strong className="text-text-primary">{data.result.targets.fatG} g</strong>
              <span className="ml-2 text-xs">
                (BMR {fmtInt(data.result.targets.bmrKcal)} · TDEE {fmtInt(data.result.targets.tdeeKcal)})
              </span>
            </p>
            <Button
              type="button"
              className="ml-auto"
              onClick={() => {
                if (!data.result.ok) return;
                onApply(data.result.targets);
                setApplied(true);
              }}
            >
              Hedefleri Plana Uygula
            </Button>
          </>
        ) : (
          <div className="flex-1">
            <MissingNote missing={data.result.missing} />
          </div>
        )}
      </div>
      {applied && (
        <p className="mt-2 text-xs text-status-success">
          Günlük kalori ve makro hedefleri plana aktarıldı; öğün kalori hedefleri orantılı güncellendi.
          İsterseniz rakamları elle düzenleyebilirsiniz.
        </p>
      )}
    </div>
  );
}
