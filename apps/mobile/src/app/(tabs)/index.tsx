import { Feather } from "@expo/vector-icons";
import { Link } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { CalorieGauge } from "../../components/CalorieGauge";
import { Body, Card, ErrorText, MacroBar, Screen } from "../../components/ui";
import { useAuth } from "../../lib/auth";
import { greetingFor, longDateTr, mealLabel, nextMeal } from "../../lib/day";
import { useActivePlan, useMe } from "../../lib/queries";

export default function HomeScreen() {
  const { state } = useAuth();
  const me = useMe();
  const plan = useActivePlan();
  const now = new Date();

  const profile = me.data?.profile as {
    fullName?: string;
    targets?: { kcal: number; protein: number; carbs: number; fat: number };
  } | null;
  const firstName = (profile?.fullName ?? (state.status === "signedIn" ? state.user.name : "")).split(" ")[0];
  const targets = plan.data?.dailyTargets ?? profile?.targets;
  const upcoming = plan.data ? nextMeal(plan.data, now) : null;

  return (
    <Screen>
      <View className="flex-row items-center gap-3 pt-2">
        <View className="h-12 w-12 items-center justify-center rounded-full border border-border-soft bg-bg-elevated">
          <Text className="font-serif text-lg text-accent-gold-dark">{firstName?.[0] ?? "N"}</Text>
        </View>
        <View className="flex-1">
          <Text className="font-serif text-2xl text-text-primary">
            {greetingFor(now)}, {firstName}
          </Text>
          <Body className="text-xs">{longDateTr(now)}</Body>
        </View>
        <Feather name="bell" size={20} color="#9C7A47" />
      </View>

      <ErrorText error={me.error ?? plan.error} />

      <Card className="gap-5">
        <Text className="font-serif text-lg text-text-primary">Günlük Kalori & Makro</Text>
        {/* Öğün kayıtları Faz 2'de eklenecek; o zamana kadar tüketim 0 olarak gösterilir. */}
        <CalorieGauge consumed={0} target={targets?.kcal ?? 0} />
        {targets && (
          <View className="gap-3">
            <MacroBar label="Protein" value={0} target={targets.protein} />
            <MacroBar label="Karbonhidrat" value={0} target={targets.carbs} />
            <MacroBar label="Yağ" value={0} target={targets.fat} />
          </View>
        )}
      </Card>

      <Card className="gap-4">
        <View className="flex-row items-center justify-between">
          <Text className="font-serif text-lg text-text-primary">Günlük Öğünlerim</Text>
          <Link href="/meals" asChild>
            <Pressable>
              <Text className="font-sans-medium text-xs text-accent-gold-dark">Tümünü gör</Text>
            </Pressable>
          </Link>
        </View>
        {plan.isLoading && <Body>Yükleniyor…</Body>}
        {plan.data === null && (
          <Body>Diyetisyeniniz planınızı yayınladığında öğünleriniz burada görünecek.</Body>
        )}
        {plan.data?.meals.map((meal) => {
          const isNext = upcoming?.type === meal.type;
          return (
            <View
              key={meal.type}
              className={`flex-row items-center gap-3 rounded-2xl border px-4 py-3 ${isNext ? "border-accent-gold bg-bg-elevated" : "border-border-soft bg-bg-canvas"}`}
            >
              <Text className="w-12 font-sans-semibold text-sm text-accent-gold-dark">
                {meal.scheduledTime}
              </Text>
              <View className="flex-1">
                <Text className="font-serif text-base text-text-primary">{mealLabel(meal)}</Text>
                {meal.note ? <Body className="text-xs">{meal.note}</Body> : null}
              </View>
              <Text className="font-sans text-xs text-text-secondary">{meal.targetKcal} kcal</Text>
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}
