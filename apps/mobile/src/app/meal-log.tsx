import { Feather } from "@expo/vector-icons";
import {
  MEAL_TYPES,
  MEAL_TYPE_LABELS_TR,
  calculateItemMacros,
  formatMacroLine,
  formatPortionItemName,
  portionGrams,
  portionUnitOf,
  sumMacroTotals,
  type Food,
  type MealType,
} from "@nutfeat/shared";
import { useMutation } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AmountPicker, type Amount } from "../components/AmountPicker";
import { DietitianComment, ReviewBadge } from "../components/Review";
import { FoodPicker, FoodStateBadge } from "../components/FoodPicker";
import { Body, Card, ErrorText, Eyebrow, Heading, PrimaryButton } from "../components/ui";
import { useAuth } from "../lib/auth";
import { useDayCache } from "../lib/day-mutations";
import { errorHaptic, successHaptic } from "../lib/haptics";
import { withOptimisticMeal } from "../lib/optimistic";
import { pickMealPhoto, readAsBlob, type PickedPhoto } from "../lib/photo";
import { todayIso, useActivePlan, useToday } from "../lib/queries";

interface DraftItem extends Amount {
  key: string;
  food: Food;
}

/** Klavye yüksekliği (içerik altına dinamik boşluk için). */
function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", (e) =>
      setHeight(e.endCoordinates.height),
    );
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () =>
      setHeight(0),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}

const isMealType = (v: unknown): v is MealType =>
  typeof v === "string" && (MEAL_TYPES as readonly string[]).includes(v);

/**
 * Öğün Kayıt Ekranı: tabak fotoğrafı + katalogdan besin/gramaj + anlık kalori/makro önizleme.
 * Kaydedilince günlük özet sunucuda atomik güncellenir; ana sayfadaki kalori halkası yenilenir.
 */
export default function MealLogScreen() {
  const params = useLocalSearchParams<{ mealType?: string }>();
  const mealType: MealType = isMealType(params.mealType) ? params.mealType : "BREAKFAST";
  const router = useRouter();
  const dayCache = useDayCache();
  const { api } = useAuth();
  const plan = useActivePlan();
  const today = useToday();

  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [items, setItems] = useState<DraftItem[]>([]);
  const [note, setNote] = useState("");
  const [photoError, setPhotoError] = useState<unknown>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const foodSectionY = useRef(0);
  const keyboardHeight = useKeyboardHeight();

  /** Arama kutusuna odaklanınca "Ne yediniz?" bölümünü ekranın üstüne kaydır; sonuçlar klavyenin üstünde kalır. */
  /** Not alanı ve Kaydet butonu klavye açıldığında klavyenin üstünde kalsın (iOS + Android). */
  const scrollToNote = () =>
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), Platform.OS === "ios" ? 280 : 160);

  const scrollToFoodSearch = () =>
    setTimeout(
      () => scrollRef.current?.scrollTo({ y: Math.max(0, foodSectionY.current - 12), animated: true }),
      120,
    );

  const planned = plan.data?.meals.find((m) => m.type === mealType);
  const logged = (today.data?.meals ?? []).filter((m) => m.mealType === mealType);

  const computed = useMemo(
    () =>
      items.map((i) => {
        const option = i.portion ? i.food.portions?.find((p) => p.key === i.portion!.key) : undefined;
        const grams = i.portion
          ? option
            ? portionGrams(option, i.portion.count)
            : 0
          : Number(i.grams.replace(",", "."));
        const name =
          i.portion && option
            ? formatPortionItemName(i.food, {
                count: i.portion.count,
                short: option.short,
                unit: portionUnitOf(i.food, option),
              })
            : i.food.displayLabel;
        return {
          ...i,
          name,
          gramsNum: grams,
          macros: grams > 0 ? calculateItemMacros(i.food.per100g, grams) : null,
        };
      }),
    [items],
  );
  const totals = sumMacroTotals(computed.flatMap((c) => (c.macros ? [c.macros] : [])));
  const valid = computed.length > 0 && computed.every((c) => c.gramsNum > 0 && c.gramsNum <= 3000);

  const save = useMutation({
    mutationFn: async () => {
      const date = todayIso();
      let mealId: string | undefined;
      let imageKey: string | undefined;
      if (photo) {
        const blob = await readAsBlob(photo.uri);
        const upload = await api.mealPhotoUploadUrl({ date, mimeType: photo.mimeType, sizeBytes: blob.size });
        const put = await fetch(upload.uploadUrl, { method: "PUT", headers: upload.headers, body: blob });
        if (!put.ok) throw new Error("Fotoğraf yüklenemedi, lütfen tekrar deneyin.");
        mealId = upload.mealId;
        imageKey = upload.key;
      }
      return api.upsertMealLog({
        date,
        mealType,
        ...(mealId ? { mealId } : {}),
        ...(imageKey ? { imageKey } : {}),
        items: computed.map((c) =>
          c.portion
            ? { foodId: c.food.foodId, portion: c.portion }
            : { foodId: c.food.foodId, grams: c.gramsNum },
        ),
        ...(note.trim() ? { clientNote: note.trim() } : {}),
      });
    },
    // Optimistic UI: ana sayfa halkası API cevabını beklemeden dolar; hata olursa eski hâline döner.
    onMutate: async () => {
      const previous = await dayCache.snapshot();
      dayCache.set((day) =>
        withOptimisticMeal(day, {
          mealId: `tmp-${Date.now()}`,
          mealType,
          totals,
          items: computed.flatMap((c) =>
            c.macros ? [{ foodId: c.food.foodId, name: c.name, grams: c.gramsNum, ...c.macros }] : [],
          ),
          photoUrl: photo?.uri ?? null,
        }),
      );
      successHaptic();
      router.back();
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      dayCache.restore(ctx?.previous);
      errorHaptic();
      Alert.alert("Öğün kaydedilemedi", err instanceof Error ? err.message : "Lütfen tekrar deneyin.");
    },
    onSettled: () => dayCache.settle(),
  });

  async function choosePhoto(source: "camera" | "library") {
    setPhotoError(null);
    try {
      const picked = await pickMealPhoto(source);
      if (picked) setPhoto(picked);
    } catch (err) {
      setPhotoError(err);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-ivory" edges={["top"]}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 + keyboardHeight }}
        >
          <View className="gap-5 px-5 pt-4">
            <View className="flex-row items-center justify-between pt-2">
              <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Kapat">
                <Feather name="x" size={22} color="#6B6056" />
              </Pressable>
              <Eyebrow>Öğün Kaydı</Eyebrow>
              <View className="w-6" />
            </View>
            <View className="gap-1">
              <Heading className="text-3xl">{MEAL_TYPE_LABELS_TR[mealType]}</Heading>
              {planned && (
                <Body>
                  {planned.scheduledTime} · Hedef {planned.targetKcal} kcal
                </Body>
              )}
            </View>

            {logged.map((m) => (
              <Card key={m.mealId} className="gap-2">
                <View className="flex-row items-center justify-between">
                  <Text className="font-sans-semibold text-xs uppercase text-champagne-gold">Kaydedildi</Text>
                  <ReviewBadge status={m.reviewStatus} compact />
                </View>
                {m.photoUrl && (
                  <Image
                    source={{ uri: m.photoUrl }}
                    className="h-40 w-full rounded-2xl"
                    resizeMode="cover"
                  />
                )}
                <Text className="font-sans-medium text-sm tabular-nums text-text-primary">
                  {formatMacroLine(m.totals)}
                </Text>
                <Text className="font-sans text-xs text-text-secondary">
                  {m.items.map((i) => i.name).join(", ")}
                </Text>
                {m.dietitianComment && (
                  <DietitianComment comment={m.dietitianComment} status={m.reviewStatus} />
                )}
              </Card>
            ))}

            <Card className="gap-3">
              <Text className="font-serif text-lg text-text-primary">Tabak fotoğrafı</Text>
              {photo ? (
                <View>
                  <Image source={{ uri: photo.uri }} className="h-56 w-full rounded-2xl" resizeMode="cover" />
                  <Pressable
                    onPress={() => setPhoto(null)}
                    className="absolute right-3 top-3 rounded-full bg-white/90 p-2"
                  >
                    <Feather name="trash-2" size={16} color="#B86B63" />
                  </Pressable>
                </View>
              ) : (
                <View className="flex-row gap-3">
                  <Pressable
                    onPress={() => void choosePhoto("camera")}
                    className="flex-1 items-center gap-2 rounded-2xl border border-dashed border-accent-gold bg-bg-canvas py-6 active:bg-bg-elevated"
                  >
                    <Feather name="camera" size={22} color="#9C7A47" />
                    <Text className="font-sans-medium text-sm text-accent-gold-dark">Fotoğraf çek</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void choosePhoto("library")}
                    className="flex-1 items-center gap-2 rounded-2xl border border-dashed border-accent-gold bg-bg-canvas py-6 active:bg-bg-elevated"
                  >
                    <Feather name="image" size={22} color="#9C7A47" />
                    <Text className="font-sans-medium text-sm text-accent-gold-dark">Galeriden seç</Text>
                  </Pressable>
                </View>
              )}
              <ErrorText error={photoError} />
            </Card>

            <View onLayout={(e) => (foodSectionY.current = e.nativeEvent.layout.y)}>
              <Card className="gap-3">
                <Text className="font-serif text-lg text-text-primary">Ne yediniz?</Text>
                {computed.map((item) => (
                  <View
                    key={item.key}
                    className="gap-2 rounded-2xl border border-hairline bg-ivory px-4 py-3"
                  >
                    <View className="flex-row items-center gap-2">
                      <Text className="flex-1 font-sans-medium text-sm text-text-primary">{item.name}</Text>
                      <FoodStateBadge food={item.food} />
                      <Pressable
                        onPress={() => setItems((xs) => xs.filter((x) => x.key !== item.key))}
                        hitSlop={8}
                      >
                        <Feather name="x" size={18} color="#6B6056" />
                      </Pressable>
                    </View>
                    <AmountPicker
                      food={item.food}
                      value={item}
                      onChange={(next) =>
                        setItems((xs) => xs.map((x) => (x.key === item.key ? { ...x, ...next } : x)))
                      }
                    />
                    {item.macros && (
                      <Text className="font-sans text-[11px] text-text-secondary">
                        {formatMacroLine(item.macros)}
                      </Text>
                    )}
                  </View>
                ))}
                <FoodPicker
                  onFocus={scrollToFoodSearch}
                  onSelect={(food) =>
                    setItems((xs) => [
                      ...xs,
                      {
                        key: `${food.foodId}-${Date.now()}`,
                        food,
                        grams: String(food.defaultServingG ?? 100),
                        portion: food.portions?.length
                          ? {
                              key: (food.portions[Math.floor(food.portions.length / 2)] ?? food.portions[0]!)
                                .key,
                              count: 1,
                            }
                          : null,
                      },
                    ])
                  }
                />
                <Body className="text-xs">(Çiğ) etiketli besinlerde gramajı pişirmeden önce tartın.</Body>
              </Card>
            </View>

            {computed.length > 0 && (
              <Card className="gap-1 border-accent-gold bg-bg-elevated">
                <Text className="font-sans-semibold text-xs uppercase text-accent-gold-dark">
                  Öğün toplamı
                </Text>
                <Text className="font-serif text-3xl tabular-nums text-text-primary">{totals.kcal} kcal</Text>
                <Text className="font-sans text-xs text-text-secondary">
                  {formatMacroLine(totals).split(" · ").slice(1).join(" · ")}
                </Text>
                {planned && (
                  <Text className="font-sans text-xs text-text-secondary">
                    Bu öğünün hedefi {planned.targetKcal} kcal
                  </Text>
                )}
              </Card>
            )}

            <TextInput
              className="min-h-20 rounded-2xl border border-hairline bg-offwhite px-4 py-3 font-sans text-sm text-text-primary"
              placeholder="Diyetisyeninize not (isteğe bağlı) — emoji kullanabilirsiniz 😊"
              placeholderTextColor="#6B605680"
              value={note}
              onChangeText={setNote}
              onFocus={scrollToNote}
              multiline
              textAlignVertical="top"
              accessibilityLabel="Diyetisyene not"
            />
            <ErrorText error={save.error} />
            <PrimaryButton
              title="Öğünü Kaydet"
              onPress={() => save.mutate()}
              loading={save.isPending}
              disabled={!valid}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
