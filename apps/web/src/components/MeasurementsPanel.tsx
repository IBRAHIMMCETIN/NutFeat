import { measurementTotalChange, type CreateTanitaInput, type MeasurementMetric } from "@nutfeat/shared";
import type { MeasurementView } from "@nutfeat/shared/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Scale, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useApi } from "../lib/auth";
import { fmt1 } from "../lib/format";
import { Bone } from "./Skeleton";
import { Button, Card, EmptyState, ErrorNote, Field, SectionTitle } from "./ui";

const METRICS: { key: MeasurementMetric; label: string; unit: string; goodWhenDown: boolean }[] = [
  { key: "weightKg", label: "Kilo", unit: "kg", goodWhenDown: true },
  { key: "bodyFatPct", label: "Yağ", unit: "%", goodWhenDown: true },
  { key: "muscleMassKg", label: "Kas", unit: "kg", goodWhenDown: false },
  { key: "bodyWaterPct", label: "Su", unit: "%", goodWhenDown: false },
  { key: "waistCm", label: "Bel", unit: "cm", goodWhenDown: true },
  { key: "hipCm", label: "Kalça", unit: "cm", goodWhenDown: true },
];

const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" }).format(new Date(`${iso}T12:00:00`));

function Delta({
  value,
  goodWhenDown,
  unit,
}: {
  value: number | undefined;
  goodWhenDown: boolean;
  unit?: string;
}) {
  if (value === undefined || value === 0) return null;
  const good = goodWhenDown ? value < 0 : value > 0;
  return (
    <span className={`ml-1 text-xs ${good ? "text-status-success" : "text-status-danger"}`}>
      {value > 0 ? "+" : ""}
      {fmt1(value)}
      {unit ? ` ${unit}` : ""}
    </span>
  );
}

const EMPTY_FORM = {
  measuredAt: new Date().toISOString().slice(0, 10),
  weightKg: "",
  bodyFatPct: "",
  muscleMassKg: "",
  bodyWaterPct: "",
  waistCm: "",
  hipCm: "",
  visceralFatRating: "",
  bmrKcal: "",
  metabolicAge: "",
  bodyFatKg: "",
  boneMassKg: "",
  chestCm: "",
  armCm: "",
  thighCm: "",
  dietitianNote: "",
};
type FormState = typeof EMPTY_FORM;

const num = (v: string) => (v.trim() === "" ? undefined : Number(v.replace(",", ".")));

function toInput(f: FormState): CreateTanitaInput {
  const opt = (k: keyof FormState, int = false) => {
    const n = num(f[k]);
    return n === undefined || Number.isNaN(n) ? {} : { [k]: int ? Math.round(n) : n };
  };
  return {
    measuredAt: f.measuredAt,
    weightKg: num(f.weightKg) ?? 0,
    bodyFatPct: num(f.bodyFatPct) ?? 0,
    muscleMassKg: num(f.muscleMassKg) ?? 0,
    ...opt("bodyWaterPct"),
    ...opt("waistCm"),
    ...opt("hipCm"),
    ...opt("visceralFatRating"),
    ...opt("bmrKcal", true),
    ...opt("metabolicAge", true),
    ...opt("bodyFatKg"),
    ...opt("boneMassKg"),
    ...opt("chestCm"),
    ...opt("armCm"),
    ...opt("thighCm"),
    ...(f.dietitianNote.trim() ? { dietitianNote: f.dietitianNote.trim() } : {}),
  };
}

/** Danışan profili: Tanita & ev ölçümleri geçmişi, değişim farkları, gelişim grafiği ve manuel Tanita girişi. */
export function MeasurementsPanel({ clientId }: { clientId: string }) {
  const api = useApi();
  const qc = useQueryClient();
  const [metric, setMetric] = useState<MeasurementMetric>("weightKg");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const { data, isLoading, error } = useQuery({
    queryKey: ["measurements", clientId],
    queryFn: () => api.measurements(clientId),
  });
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["measurements", clientId] }),
      // Yeni Tanita/kilo → klinik ihtiyaç (BMR/TDEE/makro) yeniden hesaplanır.
      qc.invalidateQueries({ queryKey: ["clinical", clientId] }),
    ]);
  const add = useMutation({
    mutationFn: (input: CreateTanitaInput) => api.addTanita(clientId, input),
    onSuccess: () => {
      setOpen(false);
      setForm(EMPTY_FORM);
      void refresh();
    },
  });
  const remove = useMutation({
    mutationFn: (m: MeasurementView) => api.deleteMeasurement(clientId, m.measurementId, m.measuredAt),
    onSuccess: () => void refresh(),
  });

  const items = data?.items ?? [];
  const latest = items[items.length - 1];
  // Toplam değişim = son ölçüm - ilk ölçüm; alttaki tabloyla aynı kronolojik sıra (aynı gün → kayıt zamanı).
  const totalChange = measurementTotalChange(items);
  const chart = items
    .filter((m) => typeof m[metric] === "number")
    .map((m) => ({ date: shortDate(m.measuredAt), value: m[metric] as number }));
  const meta = METRICS.find((m) => m.key === metric)!;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    add.mutate(toInput(form));
  };
  const input = (k: keyof FormState, label: string, step = "0.1") => (
    <Field label={label}>
      <input
        className="input"
        type="number"
        inputMode="decimal"
        step={step}
        value={form[k]}
        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
        required={k === "weightKg" || k === "bodyFatPct" || k === "muscleMassKg"}
      />
    </Field>
  );

  return (
    <Card className="p-6">
      <SectionTitle
        action={
          <Button variant="secondary" onClick={() => setOpen((v) => !v)}>
            {open ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />} Tanita Girişi
          </Button>
        }
      >
        Vücut Analizi & Ölçümler
      </SectionTitle>

      {open && (
        <form
          onSubmit={submit}
          className="mb-6 space-y-4 rounded-2xl bg-bg-surface p-5 ring-1 ring-border-soft"
        >
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4">
            <Field label="Ölçüm tarihi">
              <input
                className="input"
                type="date"
                value={form.measuredAt}
                onChange={(e) => setForm({ ...form, measuredAt: e.target.value })}
                required
              />
            </Field>
            {input("weightKg", "Kilo (kg) *")}
            {input("bodyFatPct", "Yağ oranı (%) *")}
            {input("muscleMassKg", "Kas kütlesi (kg) *")}
            {input("bodyWaterPct", "Su oranı (%)")}
            {input("waistCm", "Bel (cm)")}
            {input("hipCm", "Kalça (cm)")}
            {input("visceralFatRating", "Viseral yağ", "1")}
            {input("bmrKcal", "BMR (kcal)", "1")}
            {input("metabolicAge", "Metabolik yaş", "1")}
            {input("bodyFatKg", "Yağ kütlesi (kg)")}
            {input("boneMassKg", "Kemik kütlesi (kg)")}
            {input("chestCm", "Göğüs (cm)")}
            {input("armCm", "Kol (cm)")}
            {input("thighCm", "Bacak (cm)")}
          </div>
          <Field label="Not (danışan görür)">
            <input
              className="input"
              value={form.dietitianNote}
              maxLength={1000}
              onChange={(e) => setForm({ ...form, dietitianNote: e.target.value })}
            />
          </Field>
          <ErrorNote error={add.error} />
          <div className="flex justify-end">
            <Button type="submit" loading={add.isPending}>
              Ölçümü Kaydet
            </Button>
          </div>
        </form>
      )}

      <ErrorNote error={error ?? remove.error} />
      {isLoading && <Bone className="h-56 w-full" />}
      {!isLoading && items.length === 0 && (
        <EmptyState icon={<Scale className="h-5 w-5" />} title="Henüz ölçüm yok">
          Tanita vücut analizini buradan girebilirsiniz; danışanın evde girdiği kilo ve çevre ölçümleri de bu
          listede görünür.
        </EmptyState>
      )}

      {items.length > 0 && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {METRICS.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setMetric(m.key)}
                className={`rounded-xl px-3 py-2.5 text-left ring-1 transition ${
                  metric === m.key
                    ? "bg-champagne ring-accent-gold"
                    : "bg-bg-surface ring-border-soft hover:bg-bg-elevated"
                }`}
              >
                <p className="text-xs text-text-secondary">{m.label}</p>
                <p className="num font-serif text-lg text-text-primary">
                  {latest && typeof latest[m.key] === "number" ? fmt1(latest[m.key] as number) : "—"}
                  <span className="ml-0.5 text-xs text-text-secondary">{m.unit}</span>
                </p>
                <p className="text-[11px] text-text-secondary">
                  Toplam
                  <Delta value={totalChange[m.key]} goodWhenDown={m.goodWhenDown} unit={m.unit} />
                  {totalChange[m.key] === undefined && " —"}
                </p>
              </button>
            ))}
          </div>
          <div className="h-56">
            {chart.length >= 2 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chart} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="#EAE0D2" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12, fill: "#6B6056" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 12, fill: "#6B6056" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip formatter={(v) => [`${fmt1(Number(v))} ${meta.unit}`, meta.label]} />
                  <Line type="monotone" dataKey="value" stroke="#9C7A47" strokeWidth={2.5} dot={{ r: 3.5 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-text-secondary">
                Grafik için bu alanda en az iki ölçüm gerekiyor.
              </p>
            )}
          </div>

          {/* Telefon: ölçüm geçmişi dikey kartlar halinde. */}
          <ul className="mt-5 space-y-3 md:hidden">
            {[...items].reverse().map((m) => (
              <li
                key={m.measurementId}
                className="space-y-2 rounded-2xl border border-hairline bg-bg-surface p-4"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-text-primary">{shortDate(m.measuredAt)}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      m.source === "TANITA"
                        ? "bg-champagne text-accent-gold-dark"
                        : "bg-bg-elevated text-text-secondary"
                    }`}
                  >
                    {m.source === "TANITA" ? "Tanita" : m.source === "CLINIC" ? "Klinik" : "Danışan"}
                  </span>
                  <button
                    type="button"
                    aria-label="Ölçümü sil"
                    className="ml-auto flex h-11 w-11 items-center justify-center rounded-full text-text-secondary hover:bg-bg-elevated hover:text-status-danger"
                    onClick={() => {
                      if (confirm("Bu ölçüm silinsin mi?")) remove.mutate(m);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                  {METRICS.filter((k) => typeof m[k.key] === "number").map((k) => (
                    <div key={k.key} className="flex justify-between gap-2">
                      <dt className="text-text-secondary">{k.label}</dt>
                      <dd className="num text-text-primary">
                        {fmt1(m[k.key] as number)}
                        <Delta value={m.delta[k.key]} goodWhenDown={k.goodWhenDown} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <div className="mt-5 hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-text-secondary">
                  <th className="pb-2 font-medium">Tarih</th>
                  <th className="pb-2 font-medium">Kaynak</th>
                  {METRICS.map((m) => (
                    <th key={m.key} className="pb-2 font-medium">
                      {m.label}
                    </th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {[...items].reverse().map((m) => (
                  <tr key={m.measurementId} className="border-t border-hairline">
                    <td className="py-2.5 text-text-primary">{shortDate(m.measuredAt)}</td>
                    <td className="py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs ${
                          m.source === "TANITA"
                            ? "bg-champagne text-accent-gold-dark"
                            : "bg-bg-elevated text-text-secondary"
                        }`}
                      >
                        {m.source === "TANITA" ? "Tanita" : m.source === "CLINIC" ? "Klinik" : "Danışan"}
                      </span>
                    </td>
                    {METRICS.map((k) => (
                      <td key={k.key} className="num py-2.5 text-text-primary">
                        {typeof m[k.key] === "number" ? fmt1(m[k.key] as number) : "—"}
                        <Delta value={m.delta[k.key]} goodWhenDown={k.goodWhenDown} />
                      </td>
                    ))}
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        aria-label="Ölçümü sil"
                        className="rounded-full p-1.5 text-text-secondary hover:bg-bg-elevated hover:text-status-danger"
                        onClick={() => {
                          if (confirm("Bu ölçüm silinsin mi?")) remove.mutate(m);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}
