import { Feather } from "@expo/vector-icons";
import { formatMacroLine, measureLabel } from "@nutfeat/shared";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { MealRowSkeleton } from "../../components/Skeleton";
import { SwipeMealRow } from "../../components/SwipeMealRow";
import { Body, Card, ErrorText, Eyebrow, Heading, Placeholder, Screen } from "../../components/ui";
import { catalogItems, useQuickPlanLog } from "../../lib/day-mutations";
import { mealLabel } from "../../lib/day";
import { useActivePlan, useToday } from "../../lib/queries";
import { ClientTopBar } from "../../components/ProfileAvatarButton";

/** Günlük Diyet Planım: öğün saatleri, kalori hedefleri, öğün bazlı makro toplamları ve besin/gramajlar. */
export default function MealsScreen() {
  const plan = useActivePlan();
  const router = useRouter();
  const today = useToday();
  const quickLog = useQuickPlanLog();
  const loggedTypes = new Set((today.data?.meals ?? []).map((m) => m.mealType));

  return (
    <Screen>
      <ClientTopBar />
      <View className="gap-1 pt-2">
        <Eyebrow>Diyet Planım</Eyebrow>
        <Heading className="text-3xl">{plan.data?.title ?? "Günlük Diyet Planım"}</Heading>
        {plan.data && <Body>Günlük hedef {formatMacroLine(plan.data.dailyTargets)}</Body>}
      </View>
      {plan.data && (
        <Pressable
          onPress={() => router.push("/shopping-list")}
          accessibilityRole="button"
          className="flex-row items-center gap-3 rounded-2xl border border-hairline bg-champagne px-4 py-3 active:opacity-80"
        >
          <Feather name="shopping-bag" size={18} color="#9C7A47" />
          <View className="flex-1">
            <Text className="font-sans-medium text-sm text-text-primary">Haftalık Alışveriş Listesi</Text>
            <Body className="text-[11px]">Planınızdaki besinlerin 7 günlük toplam miktarları</Body>
          </View>
          <Feather name="chevron-right" size={18} color="#9C7A47" />
        </Pressable>
      )}
      <ErrorText error={plan.error} />
      {plan.isLoading && <MealRowSkeleton rows={3} />}
      {plan.data === null && (
        <Placeholder title="Henüz plan yok">
          Diyetisyeniniz planınızı yayınladığında burada görünecek.
        </Placeholder>
      )}
      {plan.data?.meals.map((meal) => (
        <SwipeMealRow
          key={meal.type}
          enabled={!loggedTypes.has(meal.type) && catalogItems(meal).length > 0}
          onConfirm={() => quickLog.mutate(meal)}
        >
          <Pressable
            onPress={() => router.push({ pathname: "/meal-log", params: { mealType: meal.type } })}
            className="active:opacity-90"
          >
            <Card className="gap-3">
              <View className="flex-row items-center justify-between">
                <Text className="font-serif text-xl text-text-primary">{mealLabel(meal)}</Text>
                <View className="flex-row items-center gap-1.5">
                  <Feather name="clock" size={14} color="#C5A87C" />
                  <Text className="font-sans-medium text-sm text-text-secondary">{meal.scheduledTime}</Text>
                </View>
              </View>
              <View className="self-start rounded-full bg-bg-elevated px-3 py-1">
                <Text className="font-sans-semibold text-xs text-accent-gold-dark">
                  Hedef {meal.targetKcal} kcal
                </Text>
              </View>
              {meal.totals && (
                <Text className="font-sans-medium text-xs leading-5 tabular-nums text-champagne-gold">
                  {formatMacroLine(meal.totals)}
                </Text>
              )}
              {meal.items.map((item, i) => (
                <View key={i} className="border-b border-border-soft pb-2">
                  <View className="flex-row justify-between gap-3">
                    <Text className="flex-1 font-sans text-sm text-text-primary">{item.name}</Text>
                    <Text className="font-sans-medium text-sm tabular-nums text-text-secondary">
                      {item.grams} {measureLabel(item)}
                    </Text>
                  </View>
                  {item.macros && (
                    <Text className="mt-0.5 font-sans text-[11px] leading-4 tabular-nums text-text-secondary">
                      {formatMacroLine(item.macros)}
                    </Text>
                  )}
                </View>
              ))}
              {meal.note ? (
                <View className="rounded-2xl bg-bg-elevated px-4 py-3">
                  <Text className="font-sans text-xs italic text-text-secondary">
                    Diyetisyen notu: {meal.note}
                  </Text>
                </View>
              ) : null}
              <View className="flex-row items-center justify-end gap-1.5">
                <Feather name="camera" size={14} color="#9C7A47" />
                <Text className="font-sans-medium text-xs text-accent-gold-dark">Öğünü kaydet</Text>
              </View>
            </Card>
          </Pressable>
        </SwipeMealRow>
      ))}
      {plan.data && (
        <Body className="text-center text-xs">
          (Çiğ) etiketli besinlerin gramajı pişirmeden önceki ağırlıktır.
        </Body>
      )}
    </Screen>
  );
}
