import { Feather } from "@expo/vector-icons";
import { MEAL_TYPE_LABELS_TR, foodMeasureOf, isoDateInTimeZone, type MealType } from "@nutfeat/shared";
import { ApiError } from "@nutfeat/shared/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";
import { FoodPicker } from "../../../components/FoodPicker";
import {
  Chip,
  ClinicButton,
  ClinicCard,
  ClinicField,
  ClinicHeader,
  ClinicScreen,
  ErrorNote,
  Loading,
  Muted,
  SectionTitle,
  clinic,
  cs,
} from "../../../components/clinic/ClinicUI";
import { useAuth } from "../../../lib/auth";
import {
  newItemKey,
  planDraftFrom,
  planDraftToInput,
  plannedKcalTotal,
  type PlanDraft,
  type PlanMealDraft,
} from "../../../lib/clinic-review";
import { isoToTr, trToIso } from "../../../lib/date-input";
import { successHaptic, tapHaptic } from "../../../lib/haptics";

const nf0 = new Intl.NumberFormat("tr-TR");

/**
 * Klinik Modu mobil Plan Editörü: aktif plan (varsa) veya danışan hedeflerinden üretilen taslak
 * üzerinde öğün saatleri, hedef kaloriler ve katalogdan besin atanır; yayınlanınca önceki plan
 * arşivlenir ve danışanın ekranına anında düşer. Makrolar sunucuda katalogdan hesaplanır.
 */
export default function ClinicPlanEditor() {
  const { clientId = "" } = useLocalSearchParams<{ clientId: string }>();
  const { api } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();
  const client = useQuery({ queryKey: ["clinic-client", clientId], queryFn: () => api.getClient(clientId) });
  const active = useQuery({
    queryKey: ["clinic-plan", clientId],
    queryFn: async () => {
      try {
        return await api.activeDietPlan(clientId);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }
    },
  });
  const [draft, setDraft] = useState<PlanDraft | null>(null);
  const [startTr, setStartTr] = useState("");
  const [pickerFor, setPickerFor] = useState<MealType | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (draft || !client.data || active.data === undefined) return;
    const d = planDraftFrom(
      active.data,
      client.data.targets,
      isoDateInTimeZone(new Date()),
      client.data.fullName,
    );
    setDraft(d);
    setStartTr(isoToTr(d.startDate));
  }, [client.data, active.data, draft]);

  const publish = useMutation({
    mutationFn: (input: Parameters<typeof api.publishDietPlan>[1]) => api.publishDietPlan(clientId, input),
    onSuccess: (res) => {
      successHaptic();
      qc.setQueryData(["clinic-plan", clientId], res.plan);
      void qc.invalidateQueries({ queryKey: ["clinic-summaries", clientId] });
      router.back();
    },
  });

  const setMeal = (type: MealType, patch: Partial<PlanMealDraft>) =>
    setDraft((d) =>
      d ? { ...d, meals: d.meals.map((m) => (m.type === type ? { ...m, ...patch } : m)) } : d,
    );

  const submit = () => {
    if (!draft) return;
    const startDate = trToIso(startTr);
    if (!startDate) return setError("Başlangıç tarihini GG.AA.YYYY biçiminde girin");
    const r = planDraftToInput({ ...draft, startDate }, client.data?.targets);
    if ("error" in r) return setError(r.error);
    setError(null);
    Alert.alert(
      "Plan yayınlansın mı?",
      active.data
        ? "Yeni plan yayınlanınca mevcut aktif plan arşivlenir ve danışana bildirim gider."
        : "Plan yayınlanınca danışanın ekranına düşer ve bildirim gider.",
      [
        { text: "Vazgeç", style: "cancel" },
        { text: "Yayınla", onPress: () => publish.mutate(r.input) },
      ],
    );
  };

  const name = client.data?.fullName ?? "Danışan";
  const total = draft ? plannedKcalTotal(draft) : 0;
  const daily = Number(draft?.targets.kcal.replace(",", ".")) || 0;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ClinicScreen
        header={
          <ClinicHeader
            back
            eyebrow={`Diyet Planı · ${name}`}
            title={active.data ? "Planı Düzenle" : "Yeni Plan"}
          />
        }
      >
        <ErrorNote error={client.error ?? active.error} />
        {!draft ? (
          <Loading />
        ) : (
          <>
            <ClinicCard>
              <SectionTitle>Plan Bilgileri</SectionTitle>
              <ClinicField
                label="Plan başlığı"
                value={draft.title}
                onChangeText={(title) => setDraft({ ...draft, title })}
                maxLength={120}
              />
              <ClinicField
                label="Başlangıç tarihi (GG.AA.YYYY)"
                value={startTr}
                onChangeText={setStartTr}
                keyboardType="numbers-and-punctuation"
              />
              <View style={{ flexDirection: "row", gap: 10 }}>
                {(
                  [
                    ["kcal", "Kalori"],
                    ["protein", "Protein (g)"],
                  ] as const
                ).map(([k, label]) => (
                  <ClinicField
                    key={k}
                    label={label}
                    value={draft.targets[k]}
                    onChangeText={(v) => setDraft({ ...draft, targets: { ...draft.targets, [k]: v } })}
                    keyboardType="decimal-pad"
                  />
                ))}
              </View>
              <View style={{ flexDirection: "row", gap: 10 }}>
                {(
                  [
                    ["carbs", "Karbonhidrat (g)"],
                    ["fat", "Yağ (g)"],
                  ] as const
                ).map(([k, label]) => (
                  <ClinicField
                    key={k}
                    label={label}
                    value={draft.targets[k]}
                    onChangeText={(v) => setDraft({ ...draft, targets: { ...draft.targets, [k]: v } })}
                    keyboardType="decimal-pad"
                  />
                ))}
              </View>
              <ClinicField
                label="Plan notu (isteğe bağlı)"
                value={draft.notes}
                onChangeText={(notes) => setDraft({ ...draft, notes })}
                multiline
                maxLength={2000}
              />
            </ClinicCard>

            <Muted>
              Öğün hedefleri toplamı: {nf0.format(total)} kcal
              {daily ? ` / günlük ${nf0.format(daily)} kcal` : ""}
            </Muted>

            {draft.meals.map((m) => (
              <ClinicCard key={m.type}>
                <View style={[cs.row, { justifyContent: "space-between" }]}>
                  <Text className="font-serif text-text-primary" style={{ fontSize: 18 }}>
                    {MEAL_TYPE_LABELS_TR[m.type]}
                  </Text>
                  <Chip
                    label={m.enabled ? "Planda" : "Ekle"}
                    active={m.enabled}
                    onPress={() => setMeal(m.type, { enabled: !m.enabled })}
                  />
                </View>
                {m.enabled && (
                  <>
                    <View style={{ flexDirection: "row", gap: 10 }}>
                      <ClinicField
                        label="Saat (SS:DD)"
                        value={m.scheduledTime}
                        onChangeText={(v) => setMeal(m.type, { scheduledTime: v })}
                        keyboardType="numbers-and-punctuation"
                        maxLength={5}
                      />
                      <ClinicField
                        label="Hedef kalori"
                        value={m.targetKcal}
                        onChangeText={(v) => setMeal(m.type, { targetKcal: v })}
                        keyboardType="number-pad"
                      />
                    </View>
                    {m.items.map((it) => (
                      <View key={it.key} style={[cs.row, { gap: 8 }]}>
                        <Text
                          className="font-sans text-text-primary"
                          style={{ flex: 1, fontSize: 14 }}
                          numberOfLines={2}
                        >
                          {it.name}
                        </Text>
                        <View style={{ width: 96 }}>
                          <ClinicField
                            label={it.measure === "ml" ? "ml" : "gram"}
                            value={it.grams}
                            onChangeText={(v) =>
                              setMeal(m.type, {
                                items: m.items.map((x) => (x.key === it.key ? { ...x, grams: v } : x)),
                              })
                            }
                            keyboardType="decimal-pad"
                          />
                        </View>
                        <Pressable
                          onPress={() => {
                            tapHaptic();
                            setMeal(m.type, { items: m.items.filter((x) => x.key !== it.key) });
                          }}
                          accessibilityLabel={`${it.name} besinini çıkar`}
                          hitSlop={8}
                          style={{ width: 36, height: 44, alignItems: "center", justifyContent: "center" }}
                        >
                          <Feather name="x" size={18} color={clinic.danger} />
                        </Pressable>
                      </View>
                    ))}
                    {pickerFor === m.type ? (
                      <View style={{ gap: 8 }}>
                        <FoodPicker
                          onSelect={(food) => {
                            const measure = foodMeasureOf(food);
                            setMeal(m.type, {
                              items: [
                                ...m.items,
                                {
                                  key: newItemKey(),
                                  foodId: food.foodId,
                                  name: food.displayLabel,
                                  grams: "100",
                                  ...(measure === "ml" ? { measure: "ml" as const } : {}),
                                },
                              ],
                            });
                            setPickerFor(null);
                          }}
                        />
                        <ClinicButton
                          title="Kapat"
                          variant="secondary"
                          compact
                          onPress={() => setPickerFor(null)}
                        />
                      </View>
                    ) : (
                      <ClinicButton
                        title="Besin Ekle"
                        icon="plus"
                        variant="secondary"
                        compact
                        onPress={() => setPickerFor(m.type)}
                      />
                    )}
                    <ClinicField
                      label="Öğün notu (isteğe bağlı)"
                      value={m.note}
                      onChangeText={(v) => setMeal(m.type, { note: v })}
                      maxLength={500}
                    />
                  </>
                )}
              </ClinicCard>
            ))}

            <ErrorNote error={error ? new Error(error) : publish.error} />
            <ClinicButton title="Planı Yayınla" icon="send" loading={publish.isPending} onPress={submit} />
          </>
        )}
      </ClinicScreen>
    </KeyboardAvoidingView>
  );
}
