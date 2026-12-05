import { Feather } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { Body, Card, ErrorText, Eyebrow, Heading, Placeholder, Screen } from "../../components/ui";
import { mealLabel } from "../../lib/day";
import { useActivePlan } from "../../lib/queries";

/** Günlük Diyet Planım: öğün saatleri, öğün kalori hedefleri ve önerilen besin/gramajlar. */
export default function MealsScreen() {
  const plan = useActivePlan();

  return (
    <Screen>
      <View className="gap-1 pt-2">
        <Eyebrow>Diyet Planım</Eyebrow>
        <Heading className="text-3xl">{plan.data?.title ?? "Günlük Diyet Planım"}</Heading>
        {plan.data && (
          <Body>
            Günlük hedef {plan.data.dailyTargets.kcal} kcal · P {plan.data.dailyTargets.protein} g · K{" "}
            {plan.data.dailyTargets.carbs} g · Y {plan.data.dailyTargets.fat} g
          </Body>
        )}
      </View>
      <ErrorText error={plan.error} />
      {plan.data === null && (
        <Placeholder title="Henüz plan yok">
          Diyetisyeniniz planınızı yayınladığında burada görünecek.
        </Placeholder>
      )}
      {plan.data?.meals.map((meal) => (
        <Card key={meal.type} className="gap-3">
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
          {meal.items.map((item, i) => (
            <View
              key={i}
              className="flex-row justify-between border-b border-border-soft pb-2 last:border-b-0"
            >
              <Text className="flex-1 font-sans text-sm text-text-primary">{item.name}</Text>
              <Text className="font-sans-medium text-sm text-text-secondary">{item.grams} g</Text>
            </View>
          ))}
          {meal.note ? (
            <View className="rounded-2xl bg-bg-elevated px-4 py-3">
              <Text className="font-sans text-xs italic text-text-secondary">
                Diyetisyen notu: {meal.note}
              </Text>
            </View>
          ) : null}
        </Card>
      ))}
      {plan.data && (
        <Body className="text-center text-xs">
          (Çiğ) etiketli besinlerin gramajı pişirmeden önceki ağırlıktır.
        </Body>
      )}
    </Screen>
  );
}
