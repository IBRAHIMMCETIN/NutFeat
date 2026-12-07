import { Feather } from "@expo/vector-icons";
import {
  ALLERGENS,
  ALLERGEN_LABELS_TR,
  DIETARY_PREFERENCES,
  DIETARY_PREFERENCE_LABELS_TR,
  MAX_DIETARY_NOTES_LENGTH,
  MAX_DISLIKED_FOODS,
  MAX_DISLIKED_FOOD_LENGTH,
  dislikedFoodSuggestions,
  type Allergen,
  type ClientProfile,
  type DietaryPreference,
} from "@nutfeat/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useAuth } from "../lib/auth";
import { successHaptic, tapHaptic } from "../lib/haptics";
import { useClientId } from "../lib/queries";
import { Body, ErrorText, PrimaryButton } from "./ui";

function ToggleChip({
  label,
  selected,
  onPress,
  tone = "gold",
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  tone?: "gold" | "alert";
}) {
  const on =
    tone === "alert"
      ? "border-status-danger bg-status-danger"
      : "border-accent-gold-dark bg-accent-gold-dark";
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      className={`flex-row items-center gap-1.5 rounded-full border px-4 py-2 ${selected ? on : "border-hairline bg-offwhite"}`}
    >
      {selected && <Feather name="check" size={13} color="#FFFFFF" />}
      <Text className={`font-sans-medium text-sm ${selected ? "text-white" : "text-text-primary"}`}>
        {label}
      </Text>
    </Pressable>
  );
}

function SectionLabel({ title, hint }: { title: string; hint?: string }) {
  return (
    <View className="gap-0.5">
      <Text className="font-sans-semibold text-sm text-text-primary">{title}</Text>
      {hint && <Body className="text-xs">{hint}</Body>}
    </View>
  );
}

function useDebounced<T>(value: T, ms = 250): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * Katalogdan (baharatlar dahil) sevilmeyen besin önerileri: en az 2 harf, Türkçe karakter duyarsız
 * sunucu araması ("tarcin" → "Tarçın"); listede olanlar ayıklanır.
 */
function useDislikedSuggestions(query: string, existing: string[]) {
  const { api } = useAuth();
  const q = useDebounced(query.trim());
  const search = useQuery({
    queryKey: ["foods", q, 20],
    queryFn: () => api.searchFoods(q, 20),
    enabled: q.length >= 2,
    staleTime: 5 * 60_000,
  });
  const active = query.trim().length >= 2 && q.length >= 2;
  return {
    suggestions: active ? dislikedFoodSuggestions(search.data?.items ?? [], existing, 8) : [],
    loading: active && search.isFetching,
  };
}

const toggle = <T,>(list: T[], value: T): T[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export interface DietaryDraft {
  dietaryPreferences: DietaryPreference[];
  allergens: Allergen[];
  dislikedFoods: string[];
  dietaryNotes: string;
}

export function draftOf(profile: ClientProfile | null | undefined): DietaryDraft {
  return {
    dietaryPreferences: [...(profile?.dietaryPreferences ?? [])],
    allergens: [...(profile?.allergens ?? [])],
    dislikedFoods: [...(profile?.dislikedFoods ?? [])],
    dietaryNotes: profile?.dietaryNotes ?? "",
  };
}

/** Kaydetme mutasyonu: başarılı olunca `me` sorgusu yenilenir (ilk kurulum yönlendirmesi de buna bağlıdır). */
export function useSaveDietary(onSaved?: () => void) {
  const { api } = useAuth();
  const clientId = useClientId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (draft: DietaryDraft) =>
      api.updateClientProfile(clientId, {
        dietaryPreferences: draft.dietaryPreferences,
        allergens: draft.allergens,
        dislikedFoods: draft.dislikedFoods,
        dietaryNotes: draft.dietaryNotes.trim() === "" ? null : draft.dietaryNotes.trim(),
      }),
    onSuccess: async () => {
      successHaptic();
      await qc.invalidateQueries({ queryKey: ["me"] });
      onSaved?.();
    },
  });
}

/**
 * Beslenme Tarzı, Alerjenler, Tüketmek İstemediğim Besinler ve not alanları.
 * Hem ilk kurulum ekranında hem Profilim kartında kullanılır.
 */
export function DietaryPreferencesForm({
  profile,
  submitTitle,
  onSaved,
  footer,
}: {
  profile: ClientProfile | null | undefined;
  submitTitle: string;
  onSaved?: () => void;
  /** Kaydet düğmesinin altında gösterilecek ek içerik (ör. "Şimdilik atla"). */
  footer?: (draft: DietaryDraft) => ReactNode;
}) {
  const [draft, setDraft] = useState<DietaryDraft>(() => draftOf(profile));
  const [tagInput, setTagInput] = useState("");
  const [saved, setSaved] = useState(false);
  const save = useSaveDietary(() => {
    setSaved(true);
    onSaved?.();
  });

  useEffect(() => {
    if (profile) setDraft(draftOf(profile));
  }, [profile]);

  const patch = (p: Partial<DietaryDraft>) => {
    setSaved(false);
    setDraft((d) => ({ ...d, ...p }));
  };

  function addTag(raw: string = tagInput) {
    const value = raw.trim().slice(0, MAX_DISLIKED_FOOD_LENGTH);
    if (!value) return;
    const exists = draft.dislikedFoods.some(
      (f) => f.toLocaleLowerCase("tr-TR") === value.toLocaleLowerCase("tr-TR"),
    );
    if (!exists && draft.dislikedFoods.length < MAX_DISLIKED_FOODS) {
      tapHaptic();
      patch({ dislikedFoods: [...draft.dislikedFoods, value] });
    }
    setTagInput("");
  }

  const limitReached = draft.dislikedFoods.length >= MAX_DISLIKED_FOODS;
  const { suggestions, loading } = useDislikedSuggestions(limitReached ? "" : tagInput, draft.dislikedFoods);

  return (
    <View className="gap-5">
      <View className="gap-2.5">
        <SectionLabel
          title="Beslenme Tarzı"
          hint="Birden fazla seçebilirsiniz. Seçim yoksa standart beslenme."
        />
        <View className="flex-row flex-wrap gap-2">
          {DIETARY_PREFERENCES.map((p) => (
            <ToggleChip
              key={p}
              label={DIETARY_PREFERENCE_LABELS_TR[p]}
              selected={draft.dietaryPreferences.includes(p)}
              onPress={() => patch({ dietaryPreferences: toggle(draft.dietaryPreferences, p) })}
            />
          ))}
        </View>
      </View>

      <View className="gap-2.5">
        <SectionLabel title="Alerjenler" hint="Diyetisyeniniz listenizi yazarken bu besinlerden kaçınır." />
        <View className="flex-row flex-wrap gap-2">
          {ALLERGENS.map((a) => (
            <ToggleChip
              key={a}
              tone="alert"
              label={ALLERGEN_LABELS_TR[a]}
              selected={draft.allergens.includes(a)}
              onPress={() => patch({ allergens: toggle(draft.allergens, a) })}
            />
          ))}
        </View>
      </View>

      <View className="gap-2.5">
        <SectionLabel
          title="Sevmediğim / Tüketmek İstemediğim Besinler"
          hint="Yazmaya başlayın, katalogdan seçin ya da kendi besininizi ekleyin (ör. Ciğer, Tarçın)."
        />
        <View className="flex-row items-center gap-2">
          <TextInput
            value={tagInput}
            onChangeText={setTagInput}
            onSubmitEditing={() => addTag()}
            autoCorrect={false}
            returnKeyType="done"
            blurOnSubmit={false}
            maxLength={MAX_DISLIKED_FOOD_LENGTH}
            editable={!limitReached}
            placeholder={limitReached ? `En fazla ${MAX_DISLIKED_FOODS} besin` : "Besin adı"}
            placeholderTextColor="#6B605680"
            className="flex-1 rounded-2xl border border-hairline bg-offwhite px-4 py-3 font-sans text-base text-text-primary"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Besini ekle"
            onPress={() => addTag()}
            disabled={!tagInput.trim() || limitReached}
            className={`h-12 flex-row items-center gap-1 rounded-2xl px-4 ${tagInput.trim() && !limitReached ? "bg-accent-gold-dark" : "bg-accent-gold-dark/50"}`}
          >
            <Feather name="plus" size={16} color="#FFFFFF" />
            <Text className="font-sans-semibold text-sm text-white">Ekle</Text>
          </Pressable>
        </View>
        {(suggestions.length > 0 || loading) && (
          <View className="overflow-hidden rounded-2xl border border-hairline bg-offwhite">
            <ScrollView
              style={{ maxHeight: 220 }}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator
            >
              {suggestions.map((s, i) => (
                <Pressable
                  key={s}
                  accessibilityRole="button"
                  accessibilityLabel={`${s} besinini ekle`}
                  onPress={() => addTag(s)}
                  className={`flex-row items-center gap-3 px-4 py-3 active:bg-champagne ${i > 0 ? "border-t border-hairline" : ""}`}
                >
                  <Feather name="search" size={14} color="#C5A87C" />
                  <Text className="flex-1 font-sans text-sm text-text-primary">{s}</Text>
                  <Feather name="plus-circle" size={16} color="#9C7A47" />
                </Pressable>
              ))}
              {loading && suggestions.length === 0 && (
                <View className="items-center py-3">
                  <ActivityIndicator color="#C5A87C" />
                </View>
              )}
            </ScrollView>
          </View>
        )}
        {draft.dislikedFoods.length > 0 && (
          <View className="flex-row flex-wrap gap-2">
            {draft.dislikedFoods.map((f) => (
              <Pressable
                key={f}
                accessibilityRole="button"
                accessibilityLabel={`${f} besinini kaldır`}
                onPress={() => {
                  tapHaptic();
                  patch({ dislikedFoods: draft.dislikedFoods.filter((x) => x !== f) });
                }}
                className="flex-row items-center gap-1.5 rounded-full border border-accent-gold bg-champagne px-3.5 py-2"
              >
                <Text className="font-sans-medium text-sm text-text-primary">{f}</Text>
                <Feather name="x" size={13} color="#9C7A47" />
              </Pressable>
            ))}
          </View>
        )}
      </View>

      <View className="gap-2.5">
        <SectionLabel title="Notunuz (isteğe bağlı)" hint="Ör. akşamları hafif yemek tercih ediyorum." />
        <TextInput
          value={draft.dietaryNotes}
          onChangeText={(t) => patch({ dietaryNotes: t })}
          multiline
          maxLength={MAX_DIETARY_NOTES_LENGTH}
          placeholder="Kısa bir not ekleyin"
          placeholderTextColor="#6B605680"
          textAlignVertical="top"
          className="min-h-20 rounded-2xl border border-hairline bg-offwhite px-4 py-3 font-sans text-base text-text-primary"
        />
      </View>

      <ErrorText error={save.error} />
      {saved && !save.isPending && (
        <Body className="text-xs text-status-success">Beslenme tercihleriniz kaydedildi.</Body>
      )}
      <PrimaryButton title={submitTitle} onPress={() => save.mutate(draft)} loading={save.isPending} />
      {footer?.(draft)}
    </View>
  );
}
