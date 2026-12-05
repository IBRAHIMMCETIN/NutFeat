import { foodMeasureOf, type Food } from "@nutfeat/shared";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { useAuth } from "../lib/auth";

function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Çiğ / Hazır / Pişmiş rozeti (çiğ ağırlık standardı). */
export function FoodStateBadge({ food }: { food: Pick<Food, "weightState" | "requiresCooking"> }) {
  const style =
    food.weightState === "COOKED"
      ? { label: "Pişmiş", box: "border-status-warning", text: "text-status-warning" }
      : food.requiresCooking
        ? { label: "Çiğ", box: "border-accent-gold bg-bg-elevated", text: "text-accent-gold-dark" }
        : { label: "Hazır", box: "border-status-success", text: "text-status-success" };
  return (
    <View className={`rounded-full border px-2 py-0.5 ${style.box}`}>
      <Text className={`font-sans-semibold text-[10px] uppercase ${style.text}`}>{style.label}</Text>
    </View>
  );
}

/** Katalogdan besin arama ve seçme (en az 2 harf). */
export function FoodPicker({ onSelect, onFocus }: { onSelect: (food: Food) => void; onFocus?: () => void }) {
  const { api } = useAuth();
  const [q, setQ] = useState("");
  const debounced = useDebounced(q.trim());
  const search = useQuery({
    queryKey: ["foods", debounced],
    queryFn: () => api.searchFoods(debounced, 8),
    enabled: debounced.length >= 2,
  });

  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-2 rounded-2xl border border-hairline bg-offwhite px-4">
        <Feather name="search" size={16} color="#C5A87C" />
        <TextInput
          className="flex-1 py-3.5 font-sans text-base text-text-primary"
          placeholder="Besin ara (ör. yulaf, tavuk, elma)"
          placeholderTextColor="#6B605680"
          value={q}
          onChangeText={setQ}
          onFocus={onFocus}
          autoCorrect={false}
        />
        {search.isFetching && <ActivityIndicator color="#C5A87C" />}
      </View>
      {debounced.length >= 2 &&
        (search.data?.items ?? []).map((food) => (
          <Pressable
            key={`${food.scope}-${food.foodId}`}
            onPress={() => {
              onSelect(food);
              setQ("");
            }}
            className="flex-row items-center justify-between gap-2 rounded-2xl border border-hairline bg-ivory px-4 py-3 active:bg-bg-elevated"
          >
            <View className="flex-1">
              <Text className="font-sans-medium text-sm text-text-primary">{food.displayLabel}</Text>
              <Text className="font-sans text-[11px] tabular-nums text-text-secondary">
                100 {foodMeasureOf(food)}: {food.per100g.kcal} kcal
              </Text>
            </View>
            <FoodStateBadge food={food} />
            <Feather name="plus-circle" size={20} color="#9C7A47" />
          </Pressable>
        ))}
      {debounced.length >= 2 && search.data?.items.length === 0 && (
        <Text className="px-1 font-sans text-sm text-text-secondary">Sonuç bulunamadı.</Text>
      )}
    </View>
  );
}
