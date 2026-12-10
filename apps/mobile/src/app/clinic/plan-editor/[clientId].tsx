import { Feather } from "@expo/vector-icons";
import {
  MEAL_TYPE_LABELS_TR,
  foodMeasureOf,
  isoDateInTimeZone,
  type DietPlan,
  type MacroTotals,
  type MealType,
} from "@nutfeat/shared";
import { ApiError } from "@nutfeat/shared/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { AmountPicker } from "../../../components/AmountPicker";
import { FoodPicker } from "../../../components/FoodPicker";
import { ClientPicker } from "../../../components/clinic/ClientPicker";
import {
  Chip,
  ClinicButton,
  ClinicCard,
  ClinicField,
  ClinicHeader,
  ClinicScreen,
  ErrorNote,
  Loading,
  MiniProgress,
  Muted,
  SectionTitle,
  clinic,
  cs,
} from "../../../components/clinic/ClinicUI";
import { useAuth } from "../../../lib/auth";
import { parseDecimalTr } from "../../../lib/clinic";
import {
  hydratePlanDraft,
  newItemKey,
  planDayMacros,
  planDraftFrom,
  planDraftToInput,
  planItemMacros,
  planMealMacros,
  plannedKcalTotal,
  unhydratedFoodIds,
  type PlanDraft,
  type PlanItemDraft,
  type PlanMealDraft,
} from "../../../lib/clinic-review";
import { isoToTr, trToIso } from "../../../lib/date-input";
import { successHaptic, tapHaptic } from "../../../lib/haptics";
import { PLAN_TEMPLATES, applyTemplate, copyPlanIntoDraft } from "../../../lib/plan-templates";

const nf0 = new Intl.NumberFormat("tr-TR");
const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
const macroLine = (m: MacroTotals) =>
  `${nf0.format(m.kcal)} kcal · P ${nf1.format(m.protein)} · K ${nf1.format(m.carbs)} · Y ${nf1.format(m.fat)}`;

async function fetchActivePlan(
  api: ReturnType<typeof useAuth>["api"],
  clientId: string,
): Promise<DietPlan | null> {
  try {
    return await api.activeDietPlan(clientId);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

/**
 * Klinik Modu tam kapsamlı diyet yazım editörü (web plan editörünün mobil karşılığı):
 * öğün bazlı (Sabah, Ara Öğün 1, Öğle, Ara Öğün 2, Akşam, Gece) besin ekleme — katalogdan arama +
 * gram/porsiyon ya da serbest metin madde —, saat & öğün notu, öğün ve günlük toplam kalori/makronun
 * canlı hesabı, hazır şablon ve başka plandan çoğaltma. "Kaydet ve Danışana Yayınla" ile önceki plan
 * arşivlenir ve plan danışanın Beslenme Planı ekranına anında düşer.
 */
export default function ClinicPlanEditor() {
  const { clientId = "", mode } = useLocalSearchParams<{ clientId: string; mode?: string }>();
  const { api } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();
  const client = useQuery({ queryKey: ["clinic-client", clientId], queryFn: () => api.getClient(clientId) });
  const active = useQuery({
    queryKey: ["clinic-plan", clientId],
    queryFn: () => fetchActivePlan(api, clientId),
  });
  const fresh = mode === "new";
  const [draft, setDraft] = useState<PlanDraft | null>(null);
  const [startTr, setStartTr] = useState("");
  const [pickerFor, setPickerFor] = useState<MealType | null>(null);
  const [copyOpen, setCopyOpen] = useState(false);
  const [copying, setCopying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (draft || !client.data || active.data === undefined) return;
    const d = planDraftFrom(
      fresh ? null : active.data,
      client.data.targets,
      isoDateInTimeZone(new Date()),
      client.data.fullName,
    );
    setDraft(d);
    setStartTr(isoToTr(d.startDate));
  }, [client.data, active.data, draft, fresh]);

  // Aktif plandan / kopyadan gelen katalog kalemleri için 100 g değerleri (canlı makro hesabı).
  const missing = draft ? unhydratedFoodIds(draft) : [];
  const foods = useQuery({
    queryKey: ["foods-by-ids", missing.join(",")],
    queryFn: () => api.foodsByIds(missing),
    enabled: missing.length > 0,
  });
  useEffect(() => {
    if (foods.data?.items.length) setDraft((d) => (d ? hydratePlanDraft(d, foods.data.items) : d));
  }, [foods.data]);

  const publish = useMutation({
    mutationFn: (input: Parameters<typeof api.publishDietPlan>[1]) => api.publishDietPlan(clientId, input),
    onSuccess: (res) => {
      successHaptic();
      qc.setQueryData(["clinic-plan", clientId], res.plan);
      // Plan hedefleri danışan profiline de yazılır → profil, özetler ve danışan tarafı plan sorgusu tazelenir.
      for (const key of [
        ["clinic-client", clientId],
        ["clinic-clients"],
        ["clinic-summaries", clientId],
        ["activePlan", clientId],
        ["day", clientId],
      ])
        void qc.invalidateQueries({ queryKey: key });
      router.back();
    },
  });

  const setMeal = (type: MealType, patch: Partial<PlanMealDraft>) =>
    setDraft((d) =>
      d ? { ...d, meals: d.meals.map((m) => (m.type === type ? { ...m, ...patch } : m)) } : d,
    );
  const setItem = (type: MealType, key: string, patch: Partial<PlanItemDraft>) =>
    setDraft((d) =>
      d
        ? {
            ...d,
            meals: d.meals.map((m) =>
              m.type === type
                ? { ...m, items: m.items.map((x) => (x.key === key ? { ...x, ...patch } : x)) }
                : m,
            ),
          }
        : d,
    );

  const copyFrom = async (sourceClientId: string, sourceName: string) => {
    if (!draft) return;
    setCopying(true);
    setError(null);
    try {
      const plan =
        sourceClientId === clientId ? (active.data ?? null) : await fetchActivePlan(api, sourceClientId);
      if (!plan) {
        setError(`${sourceName} için aktif plan bulunamadı.`);
        return;
      }
      tapHaptic();
      setDraft(copyPlanIntoDraft(draft, plan));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setCopying(false);
    }
  };

  const submit = () => {
    if (!draft) return;
    const startDate = trToIso(startTr);
    if (!startDate) return setError("Başlangıç tarihini GG.AA.YYYY biçiminde girin");
    const r = planDraftToInput({ ...draft, startDate }, client.data?.targets);
    if ("error" in r) return setError(r.error);
    setError(null);
    Alert.alert(
      "Plan danışana yayınlansın mı?",
      active.data
        ? "Yeni plan yayınlanınca mevcut aktif plan arşivlenir; danışanın Beslenme Planı ekranı hemen güncellenir ve bildirim gider."
        : "Plan yayınlanınca danışanın Beslenme Planı ekranına hemen düşer ve bildirim gider.",
      [
        { text: "Vazgeç", style: "cancel" },
        { text: "Yayınla", onPress: () => publish.mutate(r.input) },
      ],
    );
  };

  const name = client.data?.fullName ?? "Danışan";
  const totalTarget = draft ? plannedKcalTotal(draft) : 0;
  const daily = draft ? Number(parseDecimalTr(draft.targets.kcal)) || 0 : 0;
  const day = draft ? planDayMacros(draft) : null;
  const tgt = (k: "protein" | "carbs" | "fat") => (draft ? Number(parseDecimalTr(draft.targets[k])) || 0 : 0);
  const pct = (v: number, t: number) => (t > 0 ? Math.round((v / t) * 100) : 0);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ClinicScreen
        header={
          <ClinicHeader
            back
            eyebrow={`Diyet Planı · ${name}`}
            title={fresh || !active.data ? "Yeni Diyet Planı" : "Planı Düzenle"}
          />
        }
      >
        <ErrorNote error={client.error ?? active.error} />
        {!draft ? (
          <Loading />
        ) : (
          <>
            <ClinicCard>
              <SectionTitle>Şablon & Çoğaltma</SectionTitle>
              <Muted>Hazır öğün düzeni seçin; kaloriler günlük hedefe göre dağıtılır.</Muted>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {PLAN_TEMPLATES.map((t) => (
                  <Chip
                    key={t.id}
                    label={t.title}
                    active={false}
                    onPress={() => setDraft(applyTemplate(draft, t))}
                  />
                ))}
              </ScrollView>
              <View style={{ flexDirection: "row", gap: 10 }}>
                {active.data && fresh && (
                  <View style={{ flex: 1 }}>
                    <ClinicButton
                      title="Mevcut plandan"
                      icon="copy"
                      variant="secondary"
                      compact
                      loading={copying}
                      onPress={() => void copyFrom(clientId, name)}
                    />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <ClinicButton
                    title="Başka danışandan kopyala"
                    icon="users"
                    variant="secondary"
                    compact
                    loading={copying}
                    onPress={() => setCopyOpen(true)}
                  />
                </View>
              </View>
            </ClinicCard>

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

            {day && (
              <ClinicCard>
                <SectionTitle>Günlük Toplam (canlı)</SectionTitle>
                <MiniProgress
                  icon="zap"
                  label="Kalori"
                  value={`${nf0.format(day.kcal)} / ${nf0.format(daily)} kcal`}
                  pct={pct(day.kcal, daily)}
                />
                <MiniProgress
                  icon="award"
                  label="Protein"
                  value={`${nf1.format(day.protein)} / ${nf1.format(tgt("protein"))} g`}
                  pct={pct(day.protein, tgt("protein"))}
                />
                <MiniProgress
                  icon="layers"
                  label="Karbonhidrat"
                  value={`${nf1.format(day.carbs)} / ${nf1.format(tgt("carbs"))} g`}
                  pct={pct(day.carbs, tgt("carbs"))}
                />
                <MiniProgress
                  icon="droplet"
                  label="Yağ"
                  value={`${nf1.format(day.fat)} / ${nf1.format(tgt("fat"))} g`}
                  pct={pct(day.fat, tgt("fat"))}
                />
                <Muted>
                  Öğün kalori hedefleri toplamı {nf0.format(totalTarget)} kcal
                  {daily ? ` / günlük ${nf0.format(daily)} kcal` : ""}. Serbest metin maddeler toplama dahil
                  edilmez.
                </Muted>
              </ClinicCard>
            )}

            {draft.meals.map((m) => {
              const mealTotals = planMealMacros(m);
              return (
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
                        <PlanItemRow
                          key={it.key}
                          item={it}
                          onChange={(patch) => setItem(m.type, it.key, patch)}
                          onRemove={() => setMeal(m.type, { items: m.items.filter((x) => x.key !== it.key) })}
                        />
                      ))}
                      {m.items.length > 0 && (
                        <View style={{ borderRadius: 12, backgroundColor: clinic.bg, padding: 10 }}>
                          <Text className="font-sans-semibold text-text-primary" style={{ fontSize: 12 }}>
                            Öğün toplamı: {macroLine(mealTotals)}
                          </Text>
                        </View>
                      )}
                      {pickerFor === m.type ? (
                        <View style={{ gap: 8 }}>
                          <FoodPicker
                            onSelect={(food) => {
                              const measure = foodMeasureOf(food);
                              const portions = food.portions ?? [];
                              const mid = portions[Math.floor(portions.length / 2)] ?? portions[0];
                              setMeal(m.type, {
                                items: [
                                  ...m.items,
                                  {
                                    key: newItemKey(),
                                    foodId: food.foodId,
                                    name: food.displayLabel,
                                    grams: String(food.defaultServingG ?? 100),
                                    food,
                                    portion: mid ? { key: mid.key, count: 1 } : null,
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
                        <View style={{ flexDirection: "row", gap: 10 }}>
                          <View style={{ flex: 1 }}>
                            <ClinicButton
                              title="Besin Ekle"
                              icon="search"
                              variant="secondary"
                              compact
                              onPress={() => setPickerFor(m.type)}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <ClinicButton
                              title="Serbest Madde"
                              icon="edit-3"
                              variant="secondary"
                              compact
                              onPress={() =>
                                setMeal(m.type, {
                                  items: [...m.items, { key: newItemKey(), name: "", grams: "" }],
                                })
                              }
                            />
                          </View>
                        </View>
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
              );
            })}

            <ErrorNote error={error ? new Error(error) : publish.error} />
            <ClinicButton
              title="Kaydet ve Danışana Yayınla"
              icon="send"
              loading={publish.isPending}
              onPress={submit}
            />
          </>
        )}
      </ClinicScreen>
      <ClientPicker
        visible={copyOpen}
        title="Planı kopyalanacak danışan"
        onClose={() => setCopyOpen(false)}
        onSelect={(c) => {
          setCopyOpen(false);
          void copyFrom(c.clientId, c.fullName);
        }}
      />
    </KeyboardAvoidingView>
  );
}

/** Tek plan kalemi: katalog besini (gram/porsiyon + canlı makro) veya serbest metin madde. */
function PlanItemRow({
  item,
  onChange,
  onRemove,
}: {
  item: PlanItemDraft;
  onChange: (patch: Partial<PlanItemDraft>) => void;
  onRemove: () => void;
}) {
  const macros = planItemMacros(item);
  const free = !item.foodId;
  return (
    <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: clinic.border, paddingTop: 10 }}>
      <View style={[cs.row, { gap: 8 }]}>
        {free ? (
          <TextInput
            value={item.name}
            onChangeText={(name) => onChange({ name })}
            placeholder="Serbest madde (ör. 1 kase mercimek çorbası)"
            placeholderTextColor="#6B605680"
            maxLength={120}
            accessibilityLabel="Serbest madde adı"
            style={[cs.input, { flex: 1, minHeight: 44 }]}
          />
        ) : (
          <Text
            className="font-sans-medium text-text-primary"
            style={{ flex: 1, fontSize: 14 }}
            numberOfLines={2}
          >
            {item.name}
          </Text>
        )}
        <Pressable
          onPress={() => {
            tapHaptic();
            onRemove();
          }}
          accessibilityLabel={`${item.name || "Madde"} kalemini çıkar`}
          hitSlop={8}
          style={{ width: 36, height: 44, alignItems: "center", justifyContent: "center" }}
        >
          <Feather name="x" size={18} color={clinic.danger} />
        </Pressable>
      </View>
      {item.food ? (
        <AmountPicker
          food={item.food}
          value={{ grams: item.grams, portion: item.portion ?? null }}
          onChange={(v) => onChange({ grams: v.grams, portion: v.portion })}
        />
      ) : (
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ width: 120 }}>
            <ClinicField
              label={item.measure === "ml" ? "Miktar (ml)" : "Miktar (g)"}
              value={item.grams}
              onChangeText={(grams) => onChange({ grams })}
              keyboardType="decimal-pad"
            />
          </View>
          <ClinicField
            label="Not"
            value={item.note ?? ""}
            onChangeText={(note) => onChange({ note })}
            maxLength={200}
            placeholder="ör. haşlanmış"
          />
        </View>
      )}
      <Text className="font-sans text-text-secondary" style={{ fontSize: 12 }}>
        {macros
          ? macroLine(macros)
          : free
            ? "Serbest madde · kalori hesaplanmaz"
            : "Besin değerleri yükleniyor…"}
      </Text>
    </View>
  );
}
