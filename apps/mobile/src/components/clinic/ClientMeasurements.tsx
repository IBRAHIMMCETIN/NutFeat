import {
  CreateTanitaInputSchema,
  compareMeasurementsChronologically,
  isoDateInTimeZone,
} from "@nutfeat/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Text, View } from "react-native";
import { useAuth } from "../../lib/auth";
import { parseDecimalTr } from "../../lib/clinic";
import { isoToTr, trToIso } from "../../lib/date-input";
import { successHaptic } from "../../lib/haptics";
import { TrendChart } from "../TrendChart";
import {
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
} from "./ClinicUI";

const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${iso}T12:00:00Z`),
  );

const FIELDS = [
  { key: "weightKg", label: "Kilo (kg) *" },
  { key: "bodyFatPct", label: "Yağ oranı (%) *" },
  { key: "muscleMassKg", label: "Kas kütlesi (kg) *" },
  { key: "bodyWaterPct", label: "Vücut suyu (%)" },
  { key: "visceralFatRating", label: "Viseral yağ" },
  { key: "bmrKcal", label: "BMR (kcal)" },
  { key: "metabolicAge", label: "Metabolik yaş" },
  { key: "waistCm", label: "Bel (cm)" },
  { key: "hipCm", label: "Kalça (cm)" },
] as const;
type FieldKey = (typeof FIELDS)[number]["key"];
const EMPTY = Object.fromEntries(FIELDS.map((f) => [f.key, ""])) as Record<FieldKey, string>;

/** Manuel Tanita girişi (diyetisyen); doğrulama paylaşılan Zod şemasıyla yapılır. */
function TanitaForm({ clientId, onDone }: { clientId: string; onDone: () => void }) {
  const { api } = useAuth();
  const qc = useQueryClient();
  const [date, setDate] = useState(isoToTr(isoDateInTimeZone(new Date())));
  const [values, setValues] = useState(EMPTY);
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: (input: Parameters<typeof api.addTanita>[1]) => api.addTanita(clientId, input),
    onSuccess: () => {
      successHaptic();
      void qc.invalidateQueries({ queryKey: ["clinic-measurements", clientId] });
      void qc.invalidateQueries({ queryKey: ["clinic-clients"] });
      onDone();
    },
  });

  function submit() {
    setFormError(null);
    const measuredAt = trToIso(date);
    if (!measuredAt) return setFormError("Ölçüm tarihini GG.AA.YYYY biçiminde girin.");
    const nums: Record<string, number> = {};
    for (const f of FIELDS) {
      const n = parseDecimalTr(values[f.key]);
      if (n === undefined) continue;
      if (Number.isNaN(n)) return setFormError(`${f.label.replace(" *", "")} geçerli bir sayı olmalı.`);
      nums[f.key] = f.key === "bmrKcal" || f.key === "metabolicAge" ? Math.round(n) : n;
    }
    const parsed = CreateTanitaInputSchema.safeParse({
      measuredAt,
      ...nums,
      ...(note.trim() ? { dietitianNote: note.trim() } : {}),
    });
    if (!parsed.success) {
      const missing = ["weightKg", "bodyFatPct", "muscleMassKg"].some((k) => nums[k] === undefined);
      return setFormError(
        missing ? "Kilo, yağ oranı ve kas kütlesi zorunludur." : "Değerleri kontrol edin (aralık dışı).",
      );
    }
    save.mutate(parsed.data);
  }

  return (
    <ClinicCard>
      <SectionTitle>Yeni Tanita Ölçümü</SectionTitle>
      <ClinicField
        label="Ölçüm tarihi (GG.AA.YYYY)"
        value={date}
        onChangeText={setDate}
        keyboardType="numbers-and-punctuation"
      />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {FIELDS.map((f) => (
          <View key={f.key} style={{ width: "47%" }}>
            <ClinicField
              label={f.label}
              value={values[f.key]}
              onChangeText={(v) => setValues((s) => ({ ...s, [f.key]: v }))}
              keyboardType="decimal-pad"
            />
          </View>
        ))}
      </View>
      <ClinicField
        label="Diyetisyen notu (isteğe bağlı)"
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={1000}
      />
      {formError && <ErrorNote error={new Error(formError)} />}
      <ErrorNote error={save.error} />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}>
          <ClinicButton title="Vazgeç" variant="secondary" onPress={onDone} />
        </View>
        <View style={{ flex: 1 }}>
          <ClinicButton title="Kaydet" icon="check" onPress={submit} loading={save.isPending} />
        </View>
      </View>
    </ClinicCard>
  );
}

/** Danışan detayı "Ölçümler": kilo trend grafiği, son değerler ve Tanita / ev ölçüm geçmişi. */
export function ClientMeasurements({ clientId }: { clientId: string }) {
  const { api } = useAuth();
  const [adding, setAdding] = useState(false);
  const q = useQuery({
    queryKey: ["clinic-measurements", clientId],
    queryFn: () => api.measurements(clientId),
  });
  const asc = [...(q.data?.items ?? [])].sort(compareMeasurementsChronologically);
  const latest = asc[asc.length - 1];
  const total = q.data?.totalChange.weightKg;

  return (
    <View style={{ gap: 16 }}>
      {adding ? (
        <TanitaForm clientId={clientId} onDone={() => setAdding(false)} />
      ) : (
        <ClinicButton title="Yeni Tanita Ölçümü Ekle" icon="plus" onPress={() => setAdding(true)} />
      )}
      {q.isLoading && <Loading />}
      <ErrorNote error={q.error} />
      {q.isSuccess && asc.length === 0 && (
        <EmptyBlock icon="bar-chart-2" title="Henüz ölçüm yok">
          İlk Tanita ölçümünü ekleyin; danışan da ev ölçümlerini mobil uygulamadan girebilir.
        </EmptyBlock>
      )}
      {latest && (
        <ClinicCard>
          <SectionTitle
            action={
              total != null && total !== 0 ? (
                <StatusPill
                  label={`Toplam ${total > 0 ? "+" : ""}${nf1.format(total)} kg`}
                  tone={total < 0 ? "success" : "warning"}
                />
              ) : undefined
            }
          >
            Kilo Trendi
          </SectionTitle>
          <TrendChart
            points={asc.map((m) => ({ label: shortDate(m.measuredAt), value: m.weightKg }))}
            unit="kg"
          />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Metric label="Kilo" value={`${nf1.format(latest.weightKg)} kg`} />
            <Metric
              label="Yağ"
              value={latest.bodyFatPct != null ? `%${nf1.format(latest.bodyFatPct)}` : "—"}
            />
            <Metric
              label="Kas"
              value={latest.muscleMassKg != null ? `${nf1.format(latest.muscleMassKg)} kg` : "—"}
            />
          </View>
        </ClinicCard>
      )}
      {asc.length > 0 && (
        <ClinicCard>
          <SectionTitle>Ölçüm Geçmişi</SectionTitle>
          {[...asc].reverse().map((m) => (
            <View
              key={m.measurementId}
              style={{ gap: 6, borderTopWidth: 1, borderTopColor: clinic.border, paddingTop: 10 }}
            >
              <View style={[cs.row, { justifyContent: "space-between" }]}>
                <Text className="font-sans-semibold text-text-primary" style={{ fontSize: 14 }}>
                  {shortDate(m.measuredAt)} · {nf1.format(m.weightKg)} kg
                </Text>
                <StatusPill
                  label={m.source === "TANITA" ? "Tanita" : "Ev ölçümü"}
                  tone={m.source === "TANITA" ? "success" : "neutral"}
                />
              </View>
              <Muted>
                {[
                  m.bodyFatPct != null && `Yağ %${nf1.format(m.bodyFatPct)}`,
                  m.muscleMassKg != null && `Kas ${nf1.format(m.muscleMassKg)} kg`,
                  m.bodyWaterPct != null && `Su %${nf1.format(m.bodyWaterPct)}`,
                  m.waistCm != null && `Bel ${nf1.format(m.waistCm)} cm`,
                  m.hipCm != null && `Kalça ${nf1.format(m.hipCm)} cm`,
                  m.delta.weightKg != null &&
                    m.delta.weightKg !== 0 &&
                    `Δ ${m.delta.weightKg > 0 ? "+" : ""}${nf1.format(m.delta.weightKg)} kg`,
                ]
                  .filter(Boolean)
                  .join(" · ") || "Yalnızca kilo"}
              </Muted>
              {(m.dietitianNote || m.clientNote) && <Muted>“{m.dietitianNote ?? m.clientNote}”</Muted>}
            </View>
          ))}
        </ClinicCard>
      )}
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, borderRadius: 14, backgroundColor: clinic.bg, padding: 10, gap: 2 }}>
      <Text className="font-sans text-text-secondary" style={{ fontSize: 11 }}>
        {label}
      </Text>
      <Text className="font-sans-semibold text-text-primary" style={{ fontSize: 14 }}>
        {value}
      </Text>
    </View>
  );
}
