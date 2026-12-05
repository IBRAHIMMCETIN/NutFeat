import { Feather } from "@expo/vector-icons";
import { foodMeasureOf, portionOptionLabel, portionUnitOf, type Food } from "@nutfeat/shared";
import { Pressable, Text, TextInput, View } from "react-native";

export interface Amount {
  grams: string;
  portion: { key: string; count: number } | null;
}

/** Gram veya Adet + Boyut seçimi (yumurta M/L/XL, meyve Küçük/Orta/Büyük, ekmek dilim, zeytin adet…). */
export function AmountPicker({
  food,
  value,
  onChange,
}: {
  food: Pick<Food, "displayLabel" | "portions" | "unit" | "measure">;
  value: Amount;
  onChange: (next: Amount) => void;
}) {
  const portions = food.portions ?? [];
  const chip = (key: string | null, label: string) => {
    const selected = key === null ? value.portion === null : value.portion?.key === key;
    return (
      <Pressable
        key={key ?? "g"}
        onPress={() =>
          onChange({ ...value, portion: key === null ? null : { key, count: value.portion?.count ?? 1 } })
        }
        className={`rounded-full border px-3 py-1.5 ${selected ? "border-champagne-gold bg-champagne" : "border-hairline bg-offwhite"}`}
      >
        <Text
          className={`font-sans-medium text-xs ${selected ? "text-champagne-gold" : "text-text-secondary"}`}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View className="gap-2">
      {portions.length > 0 && (
        <View className="flex-row flex-wrap gap-1.5">
          {chip(null, foodMeasureOf(food) === "ml" ? "ml" : "Gram")}
          {portions.map((p) => chip(p.key, portionOptionLabel(food, p)))}
        </View>
      )}
      {value.portion ? (
        <View className="flex-row items-center gap-3">
          <Pressable
            accessibilityLabel="Azalt"
            onPress={() =>
              onChange({
                ...value,
                portion: {
                  ...value.portion!,
                  count: Math.max(0.5, value.portion!.count - (value.portion!.count > 1 ? 1 : 0.5)),
                },
              })
            }
            className="h-9 w-9 items-center justify-center rounded-full border border-hairline bg-offwhite"
          >
            <Feather name="minus" size={16} color="#B89356" />
          </Pressable>
          <Text className="min-w-12 text-center font-serif text-xl tabular-nums text-text-primary">
            {value.portion.count.toLocaleString("tr-TR")}
          </Text>
          <Pressable
            accessibilityLabel="Artır"
            onPress={() =>
              onChange({
                ...value,
                portion: { ...value.portion!, count: Math.min(50, value.portion!.count + 1) },
              })
            }
            className="h-9 w-9 items-center justify-center rounded-full border border-hairline bg-offwhite"
          >
            <Feather name="plus" size={16} color="#B89356" />
          </Pressable>
          <Text className="font-sans text-sm text-text-secondary">
            {(() => {
              const selected = portions.find((p) => p.key === value.portion!.key);
              return selected ? portionUnitOf(food, selected) : (food.unit ?? "Adet");
            })()}
          </Text>
        </View>
      ) : (
        <View className="flex-row items-center gap-2">
          <TextInput
            className="w-24 rounded-xl border border-hairline bg-offwhite px-3 py-2 text-right font-sans text-base tabular-nums text-text-primary"
            keyboardType="decimal-pad"
            value={value.grams}
            onChangeText={(grams) => onChange({ ...value, grams })}
            accessibilityLabel={`${food.displayLabel} gramaj`}
          />
          <Text className="font-sans text-sm text-text-secondary">{foodMeasureOf(food)}</Text>
        </View>
      )}
    </View>
  );
}
