import { Feather } from "@expo/vector-icons";
import {
  isoDateInTimeZone,
  measurementTotalChange,
  type CreateSelfMeasurementInput,
  type MeasurementMetric,
} from "@nutfeat/shared";
import type { MeasurementView } from "@nutfeat/shared/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";
import { MealRowSkeleton } from "../../components/Skeleton";
import { TrendChart } from "../../components/TrendChart";
import {
  Body,
  Card,
  ErrorText,
  Eyebrow,
  Field,
  Heading,
  PrimaryButton,
  Screen,
  softList,
} from "../../components/ui";
import { useAuth } from "../../lib/auth";
import { successHaptic, tapHaptic } from "../../lib/haptics";
import { useClientId, useMeasurements } from "../../lib/queries";
import { ClientTopBar } from "../../components/ProfileAvatarButton";

const METRICS: { key: MeasurementMetric; label: string; unit: string; goodWhenDown: boolean }[] = [
  { key: "weightKg", label: "Kilo", unit: "kg", goodWhenDown: true },
  { key: "bodyFatPct", label: "Yağ", unit: "%", goodWhenDown: true },
  { key: "muscleMassKg", label: "Kas", unit: "kg", goodWhenDown: false },
  { key: "bodyWaterPct", label: "Su", unit: "%", goodWhenDown: false },
  { key: "waistCm", label: "Bel", unit: "cm", goodWhenDown: true },
  { key: "hipCm", label: "Kalça", unit: "cm", goodWhenDown: true },
];

const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" }).format(new Date(`${iso}T12:00:00`));

function DeltaText({ value, goodWhenDown }: { value: number | undefined; goodWhenDown: boolean }) {
  if (value === undefined || value === 0) return null;
  const good = goodWhenDown ? value < 0 : value > 0;
  return (
    <Text
      className={`font-sans-medium text-[11px] tabular-nums ${good ? "text-status-success" : "text-status-danger"}`}
    >
      {value > 0 ? "+" : ""}
      {nf1.format(value)}
    </Text>
  );
}

const EMPTY = { weightKg: "", bodyFatPct: "", muscleMassKg: "", bodyWaterPct: "", waistCm: "", hipCm: "" };
const toNum = (v: string) => (v.trim() === "" ? undefined : Number(v.replace(",", ".")));

export default function MeasurementsScreen() {
  const { api } = useAuth();
  const clientId = useClientId();
  const qc = useQueryClient();
  const { data, isLoading, error } = useMeasurements();
  const [metric, setMetric] = useState<MeasurementMetric>("weightKg");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const refresh = () => qc.invalidateQueries({ queryKey: ["measurements", clientId] });
  const add = useMutation({
    mutationFn: (input: CreateSelfMeasurementInput) => api.addSelfMeasurement(clientId, input),
    onSuccess: () => {
      successHaptic();
      setForm(EMPTY);
      setAdding(false);
      void refresh();
    },
  });
  const remove = useMutation({
    mutationFn: (m: MeasurementView) => api.deleteMeasurement(clientId, m.measurementId, m.measuredAt),
    onSuccess: () => void refresh(),
  });

  const items = data?.items ?? [];
  const latest = items[items.length - 1];
  // Toplam değişim = son ölçüm - ilk ölçüm (geçmiş listesiyle aynı kronolojik sıra).
  const totalChange = measurementTotalChange(items);
  const meta = METRICS.find((m) => m.key === metric)!;
  const points = items
    .filter((m) => typeof m[metric] === "number")
    .map((m) => ({ label: shortDate(m.measuredAt), value: m[metric] as number }));

  const submit = () => {
    const weight = toNum(form.weightKg);
    if (!weight || Number.isNaN(weight)) {
      Alert.alert("Kilo gerekli", "Lütfen güncel kilonuzu girin.");
      return;
    }
    const opt = (k: keyof typeof EMPTY) => {
      const n = toNum(form[k]);
      return n === undefined || Number.isNaN(n) ? {} : { [k]: n };
    };
    add.mutate({
      measuredAt: isoDateInTimeZone(new Date()),
      weightKg: weight,
      ...opt("bodyFatPct"),
      ...opt("muscleMassKg"),
      ...opt("bodyWaterPct"),
      ...opt("waistCm"),
      ...opt("hipCm"),
    });
  };

  const field = (k: keyof typeof EMPTY, label: string) => (
    <View className="w-[48%]">
      <Field
        label={label}
        keyboardType="decimal-pad"
        value={form[k]}
        onChangeText={(v) => setForm((f) => ({ ...f, [k]: v }))}
        placeholder="—"
      />
    </View>
  );

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen>
        <ClientTopBar />
        <View className="flex-row items-end justify-between pt-2">
          <View className="gap-1">
            <Eyebrow>Gelişim</Eyebrow>
            <Heading className="text-3xl">Ölçümlerim</Heading>
          </View>
          <Pressable
            onPress={() => {
              tapHaptic();
              setAdding((v) => !v);
            }}
            className="flex-row items-center gap-1.5 rounded-full border border-hairline bg-champagne px-4 py-2"
          >
            <Feather name={adding ? "x" : "plus"} size={16} color="#9C7A47" />
            <Text className="font-sans-medium text-sm text-accent-gold-dark">
              {adding ? "Kapat" : "Ölçüm Ekle"}
            </Text>
          </Pressable>
        </View>

        {adding && (
          <Card className="gap-4">
            <Text className="font-serif text-lg text-text-primary">Bugünkü ölçümüm</Text>
            <View className="flex-row flex-wrap justify-between gap-y-3">
              {field("weightKg", "Kilo (kg) *")}
              {field("bodyFatPct", "Yağ oranı (%)")}
              {field("muscleMassKg", "Kas kütlesi (kg)")}
              {field("bodyWaterPct", "Su oranı (%)")}
              {field("waistCm", "Bel çevresi (cm)")}
              {field("hipCm", "Kalça çevresi (cm)")}
            </View>
            <ErrorText error={add.error} />
            <PrimaryButton title="Kaydet" onPress={submit} loading={add.isPending} />
            <Body className="text-[11px]">
              Tanita vücut analiziniz diyetisyeniniz tarafından girilir; burada evde aldığınız ölçümleri
              kaydedin.
            </Body>
          </Card>
        )}

        <ErrorText error={error ?? remove.error} />
        {isLoading && <MealRowSkeleton rows={3} />}

        {!isLoading && items.length === 0 && (
          <Card className="items-center gap-2 py-10">
            <Feather name="bar-chart-2" size={26} color="#B89356" />
            <Text className="font-serif text-xl text-text-primary">Henüz ölçüm yok</Text>
            <Body className="text-center">
              İlk kilonuzu ekleyin; diyetisyeninizin girdiği Tanita analizleri de burada grafikle görünür.
            </Body>
          </Card>
        )}

        {items.length > 0 && (
          <>
            <View className="flex-row flex-wrap justify-between gap-y-3">
              {METRICS.map((m) => {
                const v = latest?.[m.key];
                const active = metric === m.key;
                return (
                  <Pressable
                    key={m.key}
                    onPress={() => setMetric(m.key)}
                    className={`w-[31.5%] rounded-2xl border px-3 py-3 ${active ? "border-champagne-gold bg-champagne" : "border-hairline bg-offwhite"}`}
                  >
                    <Text className="font-sans text-[11px] text-text-secondary">{m.label}</Text>
                    <Text className="font-serif text-xl tabular-nums text-text-primary">
                      {typeof v === "number" ? nf1.format(v) : "—"}
                      <Text className="font-sans text-[11px] text-text-secondary"> {m.unit}</Text>
                    </Text>
                    <DeltaText value={totalChange[m.key]} goodWhenDown={m.goodWhenDown} />
                  </Pressable>
                );
              })}
            </View>

            <Card className="gap-3">
              <Text className="font-serif text-lg text-text-primary">{meta.label} trendi</Text>
              <TrendChart points={points} unit={meta.unit} />
            </Card>

            <Card className="gap-3">
              <Text className="font-serif text-lg text-text-primary">Geçmiş</Text>
              {[...items].reverse().map((m) => (
                <Pressable
                  key={m.measurementId}
                  onLongPress={() => {
                    if (m.source !== "SELF") return;
                    Alert.alert("Ölçüm silinsin mi?", shortDate(m.measuredAt), [
                      { text: "Vazgeç", style: "cancel" },
                      { text: "Sil", style: "destructive", onPress: () => remove.mutate(m) },
                    ]);
                  }}
                  style={softList.record}
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="font-sans-medium text-sm text-text-primary">
                      {shortDate(m.measuredAt)}
                    </Text>
                    <Text
                      className={`rounded-full px-2 py-0.5 font-sans text-[11px] ${m.source === "TANITA" ? "bg-champagne text-accent-gold-dark" : "bg-ivory text-text-secondary"}`}
                    >
                      {m.source === "TANITA" ? "Tanita · Diyetisyen" : "Ev ölçümü"}
                    </Text>
                  </View>
                  <View className="flex-row flex-wrap gap-x-4 gap-y-1.5">
                    {METRICS.filter((k) => typeof m[k.key] === "number").map((k) => (
                      <View key={k.key} className="flex-row items-baseline gap-1">
                        <Text className="font-sans text-xs text-text-secondary">{k.label}</Text>
                        <Text className="font-sans-medium text-xs tabular-nums text-text-primary">
                          {nf1.format(m[k.key] as number)} {k.unit}
                        </Text>
                        <DeltaText value={m.delta[k.key]} goodWhenDown={k.goodWhenDown} />
                      </View>
                    ))}
                  </View>
                  {m.dietitianNote ? (
                    <Body className="text-xs italic leading-[18px]">“{m.dietitianNote}”</Body>
                  ) : null}
                </Pressable>
              ))}
              <Body className="pt-1 text-[11px]">
                Kendi girdiğiniz ölçümü silmek için üzerine basılı tutun.
              </Body>
            </Card>
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
