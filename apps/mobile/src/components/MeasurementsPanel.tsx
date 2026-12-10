import { Feather } from "@expo/vector-icons";
import {
  MEASUREMENT_METRIC_META,
  SEGMENTS,
  SEGMENT_LABELS_TR,
  bmiCategoryTr,
  bmiOf,
  compareMeasurementsChronologically,
  isoDateInTimeZone,
  measurementTotalChange,
  type BodyMeasurement,
  type MeasurementMetric,
} from "@nutfeat/shared";
import type { MeasurementView } from "@nutfeat/shared/client";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useAuth } from "../lib/auth";
import { successHaptic, tapHaptic } from "../lib/haptics";
import {
  BASIC_FIELDS,
  TANITA_FIELDS,
  TANITA_REQUIRED,
  basicFormToInput,
  emptyMeasurementForm,
  measurementPatch,
  measurementToForm,
  metricSeries,
  progressSummary,
  tanitaFormToInput,
  type MeasurementFormState,
  type MeasurementKind,
} from "../lib/measurement-form";
import { TrendChart } from "./TrendChart";
import {
  Chip,
  ClinicButton,
  ClinicCard,
  ClinicField,
  EmptyBlock,
  ErrorNote,
  Loading,
  Muted,
  SectionTitle,
  StatusPill,
  clinic,
  cs,
} from "./clinic/ClinicUI";

type Audience = "client" | "dietitian";
type ProfileBasics =
  { heightCm?: number; startWeightKg?: number; targetWeightKg?: number } | null | undefined;

const nf0 = new Intl.NumberFormat("tr-TR");
const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${iso}T12:00:00Z`),
  );
const longDate = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));
const signed = (n: number, unit = "") => `${n > 0 ? "+" : ""}${nf1.format(n)}${unit ? ` ${unit}` : ""}`;
const fmtValue = (k: MeasurementMetric, v: number) => {
  const meta = MEASUREMENT_METRIC_META[k];
  const n = meta.integer ? nf0.format(v) : nf1.format(v);
  return meta.unit === "%" ? `%${n}` : meta.unit ? `${n} ${meta.unit}` : n;
};
const SOURCE_LABEL: Record<BodyMeasurement["source"], string> = {
  TANITA: "Tanita",
  CLINIC: "Klinik ölçümü",
  SELF: "Ev ölçümü",
};

export const measurementsQueryKey = (audience: Audience, clientId: string) =>
  audience === "dietitian" ? ["clinic-measurements", clientId] : ["measurements", clientId];

/**
 * Yeni ölçüm/Tanita sonrası bağlı tüm alanlar: ölçüm listeleri (iki taraf), güncel kilo (liste
 * kartları), BMR tabanlı klinik ihtiyaç, profil (BKİ/özet kartları) ve bugünün özeti.
 */
export function invalidateMeasurementQueries(qc: QueryClient, clientId: string): void {
  for (const key of [
    ["measurements", clientId],
    ["clinic-measurements", clientId],
    ["clinical", clientId],
    ["clinic-clinical", clientId],
    ["clinic-clients"],
    ["clinic-client", clientId],
    ["me"],
  ])
    void qc.invalidateQueries({ queryKey: key });
}

function DeltaText({
  value,
  metric,
  unit,
}: {
  value: number | undefined | null;
  metric: MeasurementMetric;
  unit?: string;
}) {
  if (value == null || value === 0) return null;
  const good = MEASUREMENT_METRIC_META[metric].goodWhenDown ? value < 0 : value > 0;
  return (
    <Text
      className="font-sans-medium"
      style={{ fontSize: 11, color: good ? clinic.success : clinic.danger, fontVariant: ["tabular-nums"] }}
    >
      {signed(value, unit)}
    </Text>
  );
}

function SummaryTile({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "good" | "bad";
}) {
  return (
    <View style={{ width: "48%", borderRadius: 16, backgroundColor: clinic.bg, padding: 12, gap: 2 }}>
      <Text className="font-sans text-text-secondary" style={{ fontSize: 11 }}>
        {label}
      </Text>
      <Text
        className="font-serif"
        style={{
          fontSize: 20,
          color: tone === "good" ? clinic.success : tone === "bad" ? clinic.danger : clinic.text,
        }}
      >
        {value}
      </Text>
      {hint ? (
        <Text className="font-sans text-text-secondary" style={{ fontSize: 11 }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/** Ölçüm ekleme / düzenleme formu (Tanita tam analiz veya kilo & çevre ölçümü). */
function MeasurementForm({
  clientId,
  audience,
  kind,
  editing,
  onDone,
}: {
  clientId: string;
  audience: Audience;
  kind: MeasurementKind;
  editing?: BodyMeasurement;
  onDone: () => void;
}) {
  const { api } = useAuth();
  const qc = useQueryClient();
  const [state, setState] = useState<MeasurementFormState>(() =>
    editing ? measurementToForm(editing, audience) : emptyMeasurementForm(isoDateInTimeZone(new Date())),
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [showSegmental, setShowSegmental] = useState(
    !!editing?.segmental && Object.keys(editing.segmental).length > 0,
  );
  const tanita = kind === "TANITA";
  const fields = tanita ? TANITA_FIELDS : BASIC_FIELDS;

  const save = useMutation({
    mutationFn: async () => {
      if (editing) {
        const r = measurementPatch(editing, state, audience);
        if ("error" in r) throw new Error(r.error);
        return api.updateMeasurement(clientId, editing.measurementId, editing.measuredAt, r.input);
      }
      if (tanita) {
        const r = tanitaFormToInput(state);
        if ("error" in r) throw new Error(r.error);
        return api.addTanita(clientId, r.input);
      }
      const r = basicFormToInput(state, audience);
      if ("error" in r) throw new Error(r.error);
      return api.addSelfMeasurement(clientId, r.input);
    },
    onSuccess: () => {
      successHaptic();
      invalidateMeasurementQueries(qc, clientId);
      onDone();
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : String(err)),
  });

  const setValue = (k: MeasurementMetric, v: string) =>
    setState((s) => ({ ...s, values: { ...s.values, [k]: v } }));
  const title = editing
    ? `Ölçümü Düzenle · ${SOURCE_LABEL[editing.source]}`
    : tanita
      ? "Yeni Tanita Vücut Analizi"
      : audience === "dietitian"
        ? "Yeni Kilo & Çevre Ölçümü"
        : "Bugünkü Ölçümüm";

  return (
    <ClinicCard>
      <SectionTitle>{title}</SectionTitle>
      <ClinicField
        label="Ölçüm tarihi (GG.AA.YYYY)"
        value={state.date}
        onChangeText={(date) => setState((s) => ({ ...s, date }))}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
      />
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 }}>
        {fields.map((k) => (
          <View key={k} style={{ width: "48%" }}>
            <ClinicField
              label={`${MEASUREMENT_METRIC_META[k].formLabel}${
                k === "weightKg" || (tanita && TANITA_REQUIRED.includes(k)) ? " *" : ""
              }`}
              value={state.values[k] ?? ""}
              onChangeText={(v) => setValue(k, v)}
              keyboardType="decimal-pad"
              placeholder="—"
            />
          </View>
        ))}
      </View>
      {tanita && (
        <>
          <Pressable
            onPress={() => setShowSegmental((v) => !v)}
            accessibilityRole="button"
            style={[cs.row, { gap: 6, minHeight: 36 }]}
          >
            <Feather name={showSegmental ? "chevron-up" : "chevron-down"} size={16} color={clinic.goldDark} />
            <Text className="font-sans-semibold" style={{ fontSize: 13, color: clinic.goldDark }}>
              Segmental analiz (isteğe bağlı)
            </Text>
          </Pressable>
          {showSegmental &&
            SEGMENTS.map((s) => (
              <View key={s} style={{ gap: 6 }}>
                <Text className="font-sans-medium text-text-primary" style={{ fontSize: 13 }}>
                  {SEGMENT_LABELS_TR[s]}
                </Text>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <ClinicField
                    label="Yağ (%)"
                    value={state.segmental[s]?.fatPct ?? ""}
                    onChangeText={(v) =>
                      setState((st) => ({
                        ...st,
                        segmental: { ...st.segmental, [s]: { muscleKg: "", ...st.segmental[s], fatPct: v } },
                      }))
                    }
                    keyboardType="decimal-pad"
                  />
                  <ClinicField
                    label="Kas (kg)"
                    value={state.segmental[s]?.muscleKg ?? ""}
                    onChangeText={(v) =>
                      setState((st) => ({
                        ...st,
                        segmental: { ...st.segmental, [s]: { fatPct: "", ...st.segmental[s], muscleKg: v } },
                      }))
                    }
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>
            ))}
        </>
      )}
      <ClinicField
        label={audience === "dietitian" ? "Diyetisyen notu (isteğe bağlı)" : "Not (isteğe bağlı)"}
        value={state.note}
        onChangeText={(note) => setState((s) => ({ ...s, note }))}
        multiline
        maxLength={audience === "dietitian" ? 1000 : 300}
      />
      <ErrorNote error={formError ? new Error(formError) : null} />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}>
          <ClinicButton title="Vazgeç" variant="secondary" onPress={onDone} />
        </View>
        <View style={{ flex: 1 }}>
          <ClinicButton
            title="Kaydet"
            icon="check"
            loading={save.isPending}
            onPress={() => {
              setFormError(null);
              save.mutate();
            }}
          />
        </View>
      </View>
    </ClinicCard>
  );
}

/** BMR tabanlı günlük kalori önerisi (diyetisyen): yeni Tanita/kilo ile otomatik yeniden hesaplanır. */
function ClinicalSuggestion({ clientId }: { clientId: string }) {
  const { api } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["clinic-clinical", clientId],
    queryFn: () => api.clinicalTargets(clientId),
  });
  const apply = useMutation({
    mutationFn: (t: { kcal: number; protein: number; carbs: number; fat: number }) =>
      api.updateTargets(clientId, t),
    onSuccess: () => {
      successHaptic();
      for (const key of [
        ["clinic-client", clientId],
        ["clinic-clients"],
        ["clinic-summaries", clientId],
        ["clinic-plan", clientId],
      ])
        void qc.invalidateQueries({ queryKey: key });
    },
  });
  if (!q.data) return null;
  const r = q.data.result;
  if (!r.ok) {
    return (
      <ClinicCard>
        <SectionTitle>Günlük Kalori Önerisi</SectionTitle>
        <Muted>Hesaplama için profilde eksik bilgi var (boy, doğum tarihi, cinsiyet, aktivite, hedef).</Muted>
      </ClinicCard>
    );
  }
  const t = r.targets;
  return (
    <ClinicCard>
      <SectionTitle
        action={<StatusPill label={t.formula === "KATCH_MCARDLE" ? "Katch-McArdle" : "Mifflin-St Jeor"} />}
      >
        Günlük Kalori Önerisi
      </SectionTitle>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 }}>
        <SummaryTile label="BMR" value={`${nf0.format(t.bmrKcal)} kcal`} />
        <SummaryTile label="TDEE" value={`${nf0.format(t.tdeeKcal)} kcal`} />
        <SummaryTile
          label="Önerilen hedef"
          value={`${nf0.format(t.targetKcal)} kcal`}
          hint={signed(t.kcalAdjustment, "kcal")}
        />
        <SummaryTile
          label="P / K / Y"
          value={`${nf0.format(t.proteinG)} · ${nf0.format(t.carbsG)} · ${nf0.format(t.fatG)} g`}
        />
      </View>
      <Muted>
        Son ölçüm: {nf1.format(t.weightKg)} kg. Yeni Tanita girildiğinde öneri otomatik güncellenir.
      </Muted>
      <ErrorNote error={apply.error} />
      {apply.isSuccess && <Muted>Öneri günlük hedeflere ve aktif plana uygulandı.</Muted>}
      <ClinicButton
        title="Öneriyi Hedeflere Uygula"
        icon="target"
        variant="secondary"
        loading={apply.isPending}
        onPress={() =>
          Alert.alert(
            "Hedefler güncellensin mi?",
            `${nf0.format(t.targetKcal)} kcal · P ${t.proteinG} · K ${t.carbsG} · Y ${t.fatG} g`,
            [
              { text: "Vazgeç", style: "cancel" },
              {
                text: "Uygula",
                onPress: () =>
                  apply.mutate({ kcal: t.targetKcal, protein: t.proteinG, carbs: t.carbsG, fat: t.fatG }),
              },
            ],
          )
        }
      />
    </ClinicCard>
  );
}

/**
 * Ölçümler & Tanita paneli — danışanın "Ölçümlerim" sekmesi ve Klinik Modu danışan detayı aynı
 * bileşeni kullanır (birebir aynı grafik, özet ve geçmiş): değişim özet kartları, BKİ, alan seçmeli
 * zaman serisi grafiği, segmental analiz, kronolojik geçmiş + detay, ekleme / düzenleme / silme.
 */
export function MeasurementsPanel({
  clientId,
  audience,
  profile,
}: {
  clientId: string;
  audience: Audience;
  profile: ProfileBasics;
}) {
  const { api } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: measurementsQueryKey(audience, clientId),
    queryFn: () => api.measurements(clientId),
    enabled: !!clientId,
  });
  const [metric, setMetric] = useState<MeasurementMetric | "bmi">("weightKg");
  const [form, setForm] = useState<{ kind: MeasurementKind; editing?: BodyMeasurement } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const remove = useMutation({
    mutationFn: (m: MeasurementView) => api.deleteMeasurement(clientId, m.measurementId, m.measuredAt),
    onSuccess: () => invalidateMeasurementQueries(qc, clientId),
  });

  const items = [...(q.data?.items ?? [])].sort(compareMeasurementsChronologically);
  const latest = items.at(-1);
  const total = measurementTotalChange(items);
  const summary = progressSummary(items, profile);
  const canEdit = (m: BodyMeasurement) => audience === "dietitian" || m.source === "SELF";
  const available = (Object.keys(MEASUREMENT_METRIC_META) as MeasurementMetric[]).filter((k) =>
    items.some((m) => typeof m[k] === "number"),
  );
  const series = metricSeries(items, metric, profile?.heightCm);
  const metricLabel = metric === "bmi" ? "BKİ" : MEASUREMENT_METRIC_META[metric].label;
  const metricUnit = metric === "bmi" ? "kg/m²" : MEASUREMENT_METRIC_META[metric].unit;
  const latestTanita = [...items].reverse().find((m) => m.source === "TANITA");
  const seg = latestTanita?.segmental;

  const confirmDelete = (m: MeasurementView) =>
    Alert.alert("Ölçüm silinsin mi?", `${longDate(m.measuredAt)} · ${SOURCE_LABEL[m.source]}`, [
      { text: "Vazgeç", style: "cancel" },
      { text: "Sil", style: "destructive", onPress: () => remove.mutate(m) },
    ]);

  return (
    <View style={{ gap: 16 }}>
      {form ? (
        <MeasurementForm
          key={form.editing?.measurementId ?? form.kind}
          clientId={clientId}
          audience={audience}
          kind={form.kind}
          editing={form.editing}
          onDone={() => setForm(null)}
        />
      ) : audience === "dietitian" ? (
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1 }}>
            <ClinicButton title="Tanita Girişi" icon="activity" onPress={() => setForm({ kind: "TANITA" })} />
          </View>
          <View style={{ flex: 1 }}>
            <ClinicButton
              title="Kilo & Çevre"
              icon="plus"
              variant="secondary"
              onPress={() => setForm({ kind: "BASIC" })}
            />
          </View>
        </View>
      ) : (
        <ClinicButton title="Ölçüm Ekle" icon="plus" onPress={() => setForm({ kind: "BASIC" })} />
      )}

      {q.isLoading && <Loading />}
      <ErrorNote error={q.error ?? remove.error} />
      {q.isSuccess && items.length === 0 && (
        <EmptyBlock icon="bar-chart-2" title="Henüz ölçüm yok">
          {audience === "dietitian"
            ? "İlk Tanita analizini veya kilo/çevre ölçümünü ekleyin; danışanın ekranına anında yansır."
            : "İlk kilonuzu ekleyin; diyetisyeninizin girdiği Tanita analizleri de burada grafikle görünür."}
        </EmptyBlock>
      )}

      {latest && (
        <ClinicCard>
          <SectionTitle>Değişim Özeti</SectionTitle>
          <View
            style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 }}
          >
            <SummaryTile
              label="Güncel kilo"
              value={`${nf1.format(latest.weightKg)} kg`}
              hint={shortDate(latest.measuredAt)}
            />
            <SummaryTile
              label="BKİ"
              value={summary.bmi !== null ? nf1.format(summary.bmi) : "—"}
              hint={summary.bmi !== null ? bmiCategoryTr(summary.bmi) : "Boy bilgisi gerekli"}
            />
            <SummaryTile
              label="Başlangıca göre"
              value={summary.sinceStartKg !== null ? signed(summary.sinceStartKg, "kg") : "—"}
              hint={
                summary.startWeightKg !== null
                  ? `Başlangıç ${nf1.format(summary.startWeightKg)} kg`
                  : undefined
              }
              tone={summary.sinceStartKg ? (summary.sinceStartKg < 0 ? "good" : "bad") : undefined}
            />
            <SummaryTile
              label="Son ölçüme göre"
              value={summary.sinceLastKg !== null ? signed(summary.sinceLastKg, "kg") : "—"}
              tone={summary.sinceLastKg ? (summary.sinceLastKg < 0 ? "good" : "bad") : undefined}
            />
          </View>
          {summary.toTargetKg !== null && (
            <Muted>
              {summary.toTargetKg > 0
                ? `Hedef kiloya ${nf1.format(summary.toTargetKg)} kg kaldı (${nf1.format(profile!.targetWeightKg!)} kg).`
                : `Hedef kiloya ulaşıldı (${nf1.format(profile!.targetWeightKg!)} kg).`}
            </Muted>
          )}
        </ClinicCard>
      )}

      {items.length > 0 && (
        <ClinicCard>
          <SectionTitle>{metricLabel} Grafiği</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {available.slice(0, 1).map((k) => (
              <Chip
                key={k}
                label={MEASUREMENT_METRIC_META[k].label}
                active={metric === k}
                onPress={() => setMetric(k)}
              />
            ))}
            {profile?.heightCm ? (
              <Chip label="BKİ" active={metric === "bmi"} onPress={() => setMetric("bmi")} />
            ) : null}
            {available.slice(1).map((k) => (
              <Chip
                key={k}
                label={MEASUREMENT_METRIC_META[k].label}
                active={metric === k}
                onPress={() => setMetric(k)}
              />
            ))}
          </ScrollView>
          <TrendChart
            points={series.map((p) => ({ label: shortDate(p.measuredAt), value: p.value }))}
            unit={metricUnit}
          />
          <View
            style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 8 }}
          >
            {available.map((k) => {
              const v = latest?.[k];
              return (
                <Pressable
                  key={k}
                  onPress={() => setMetric(k)}
                  style={{
                    width: "31.5%",
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: metric === k ? clinic.goldDark : clinic.border,
                    backgroundColor: metric === k ? "#F4EDE2" : clinic.card,
                    padding: 10,
                    gap: 2,
                  }}
                >
                  <Text className="font-sans text-text-secondary" style={{ fontSize: 11 }} numberOfLines={1}>
                    {MEASUREMENT_METRIC_META[k].label}
                  </Text>
                  <Text className="font-serif text-text-primary" style={{ fontSize: 16 }} numberOfLines={1}>
                    {typeof v === "number" ? fmtValue(k, v) : "—"}
                  </Text>
                  <DeltaText value={total[k]} metric={k} />
                </Pressable>
              );
            })}
          </View>
          <Muted>Kutulardaki fark: ilk ölçümden bu yana toplam değişim.</Muted>
        </ClinicCard>
      )}

      {seg && Object.keys(seg).length > 0 && (
        <ClinicCard>
          <SectionTitle action={<StatusPill label={shortDate(latestTanita!.measuredAt)} />}>
            Segmental Analiz
          </SectionTitle>
          {SEGMENTS.filter((s) => seg[s]).map((s) => (
            <View key={s} style={[cs.row, { justifyContent: "space-between" }]}>
              <Text className="font-sans-medium text-text-primary" style={{ fontSize: 13 }}>
                {SEGMENT_LABELS_TR[s]}
              </Text>
              <Text className="font-sans text-text-secondary" style={{ fontSize: 13 }}>
                {[
                  seg[s]?.fatPct != null && `Yağ %${nf1.format(seg[s]!.fatPct!)}`,
                  seg[s]?.muscleKg != null && `Kas ${nf1.format(seg[s]!.muscleKg!)} kg`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
          ))}
        </ClinicCard>
      )}

      {audience === "dietitian" && items.length > 0 && <ClinicalSuggestion clientId={clientId} />}

      {items.length > 0 && (
        <ClinicCard>
          <SectionTitle>Ölçüm Geçmişi</SectionTitle>
          {[...(q.data?.items ?? [])]
            .sort(compareMeasurementsChronologically)
            .reverse()
            .map((m) => {
              const open = openId === m.measurementId;
              const keys = (Object.keys(MEASUREMENT_METRIC_META) as MeasurementMetric[]).filter(
                (k) => typeof m[k] === "number",
              );
              const bmi = bmiOf(m.weightKg, profile?.heightCm);
              return (
                <Pressable
                  key={m.measurementId}
                  onPress={() => {
                    tapHaptic();
                    setOpenId(open ? null : m.measurementId);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: open }}
                  style={{ gap: 6, borderTopWidth: 1, borderTopColor: clinic.border, paddingTop: 10 }}
                >
                  <View style={[cs.row, { justifyContent: "space-between" }]}>
                    <Text className="font-sans-semibold text-text-primary" style={{ fontSize: 14 }}>
                      {shortDate(m.measuredAt)} · {nf1.format(m.weightKg)} kg{" "}
                    </Text>
                    <View style={[cs.row, { gap: 6 }]}>
                      <DeltaText value={m.delta.weightKg} metric="weightKg" unit="kg" />
                      <StatusPill
                        label={SOURCE_LABEL[m.source]}
                        tone={
                          m.source === "TANITA" ? "success" : m.source === "CLINIC" ? "warning" : "neutral"
                        }
                      />
                      <Feather name={open ? "chevron-up" : "chevron-down"} size={16} color={clinic.muted} />
                    </View>
                  </View>
                  {!open ? (
                    <Muted>
                      {keys
                        .filter((k) => k !== "weightKg")
                        .slice(0, 4)
                        .map((k) => `${MEASUREMENT_METRIC_META[k].label} ${fmtValue(k, m[k] as number)}`)
                        .join(" · ") || "Yalnızca kilo"}
                    </Muted>
                  ) : (
                    <View style={{ gap: 6 }}>
                      <Text className="font-sans text-text-secondary" style={{ fontSize: 12 }}>
                        {longDate(m.measuredAt)}
                      </Text>
                      {bmi !== null && (
                        <View style={[cs.row, { justifyContent: "space-between" }]}>
                          <Text className="font-sans text-text-secondary" style={{ fontSize: 13 }}>
                            BKİ
                          </Text>
                          <Text className="font-sans-medium text-text-primary" style={{ fontSize: 13 }}>
                            {nf1.format(bmi)} · {bmiCategoryTr(bmi)}
                          </Text>
                        </View>
                      )}
                      {keys.map((k) => (
                        <View key={k} style={[cs.row, { justifyContent: "space-between" }]}>
                          <Text className="font-sans text-text-secondary" style={{ fontSize: 13 }}>
                            {MEASUREMENT_METRIC_META[k].label}
                          </Text>
                          <View style={[cs.row, { gap: 8 }]}>
                            <Text className="font-sans-medium text-text-primary" style={{ fontSize: 13 }}>
                              {fmtValue(k, m[k] as number)}
                            </Text>
                            <DeltaText value={m.delta[k]} metric={k} />
                          </View>
                        </View>
                      ))}
                      {m.segmental &&
                        SEGMENTS.filter((s) => m.segmental?.[s]).map((s) => (
                          <View key={s} style={[cs.row, { justifyContent: "space-between" }]}>
                            <Text className="font-sans text-text-secondary" style={{ fontSize: 13 }}>
                              {SEGMENT_LABELS_TR[s]}
                            </Text>
                            <Text className="font-sans-medium text-text-primary" style={{ fontSize: 13 }}>
                              {[
                                m.segmental?.[s]?.fatPct != null &&
                                  `Yağ %${nf1.format(m.segmental[s]!.fatPct!)}`,
                                m.segmental?.[s]?.muscleKg != null &&
                                  `Kas ${nf1.format(m.segmental[s]!.muscleKg!)} kg`,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </Text>
                          </View>
                        ))}
                      {m.dietitianNote ? <Muted>Diyetisyen notu: “{m.dietitianNote}”</Muted> : null}
                      {m.clientNote ? <Muted>Danışan notu: “{m.clientNote}”</Muted> : null}
                      {canEdit(m) ? (
                        <View style={{ flexDirection: "row", gap: 10 }}>
                          <View style={{ flex: 1 }}>
                            <ClinicButton
                              title="Düzenle"
                              icon="edit-3"
                              variant="secondary"
                              compact
                              onPress={() =>
                                setForm({ kind: m.source === "TANITA" ? "TANITA" : "BASIC", editing: m })
                              }
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <ClinicButton
                              title="Sil"
                              icon="trash-2"
                              variant="danger"
                              compact
                              loading={remove.isPending}
                              onPress={() => confirmDelete(m)}
                            />
                          </View>
                        </View>
                      ) : (
                        <Muted>Bu kayıt diyetisyeniniz tarafından girildi; yalnızca o düzenleyebilir.</Muted>
                      )}
                    </View>
                  )}
                </Pressable>
              );
            })}
        </ClinicCard>
      )}
    </View>
  );
}
