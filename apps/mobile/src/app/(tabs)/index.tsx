import { Feather } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { CalorieGauge } from "../../components/CalorieGauge";
import { Body, Card, ErrorText, MacroBar, Screen } from "../../components/ui";
import { useAuth } from "../../lib/auth";
import { greetingFor, longDateTr, mealLabel, nextMeal } from "../../lib/day";
import { todayIso, useActivePlan, useClientId, useMe, useToday } from "../../lib/queries";

const WATER_STEPS = [200, 250, 500] as const;

export default function HomeScreen() {
  const { state, api } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const clientId = useClientId();
  const me = useMe();
  const plan = useActivePlan();
  const today = useToday();
  const now = new Date();

  const profile = me.data?.profile as { fullName?: string } | null;
  const firstName = (profile?.fullName ?? (state.status === "signedIn" ? state.user.name : "")).split(" ")[0];
  const summary = today.data?.summary;
  const upcoming = plan.data ? nextMeal(plan.data, now) : null;
  const loggedTypes = new Map((today.data?.meals ?? []).map((m) => [m.mealType, m]));

  const water = useMutation({
    mutationFn: (amountMl: number) => api.addWater(clientId, todayIso(), { amountMl }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["day"] }),
  });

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

      <ErrorText error={me.error ?? plan.error ?? today.error} />

      <Card className="gap-5">
        <Text className="font-serif text-lg text-text-primary">Günlük Kalori & Makro</Text>
        <CalorieGauge consumed={summary?.consumedKcal ?? 0} target={summary?.targetKcal ?? 0} />
        {summary && (
          <View className="gap-3">
            <MacroBar label="Protein" value={summary.consumedProtein} target={summary.targetProtein} />
            <MacroBar label="Karbonhidrat" value={summary.consumedCarbs} target={summary.targetCarbs} />
            <MacroBar label="Yağ" value={summary.consumedFat} target={summary.targetFat} />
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
          const logged = loggedTypes.get(meal.type);
          const isNext = !logged && upcoming?.type === meal.type;
          return (
            <Pressable
              key={meal.type}
              onPress={() => router.push({ pathname: "/meal-log", params: { mealType: meal.type } })}
              className={`flex-row items-center gap-3 rounded-2xl border px-4 py-3 active:opacity-80 ${isNext ? "border-accent-gold bg-bg-elevated" : "border-border-soft bg-bg-canvas"}`}
            >
              <Text className="w-12 font-sans-semibold text-sm text-accent-gold-dark">
                {meal.scheduledTime}
              </Text>
              <View className="flex-1">
                <Text className="font-serif text-base text-text-primary">{mealLabel(meal)}</Text>
                {logged ? (
                  <Body className="text-xs">
                    {logged.totals.kcal} kcal ·{" "}
                    {logged.reviewStatus === "REVIEWED" ? "Diyetisyen onayladı" : "İnceleme bekliyor"}
                  </Body>
                ) : (
                  <Body className="text-xs">Hedef {meal.targetKcal} kcal</Body>
                )}
              </View>
              {logged ? (
                <Feather name="check-circle" size={20} color="#7A9178" />
              ) : (
                <Feather name="plus-circle" size={20} color="#C5A87C" />
              )}
            </Pressable>
          );
        })}
      </Card>

      <Card className="gap-4">
        <View className="flex-row items-end justify-between">
          <Text className="font-serif text-lg text-text-primary">Akıllı Su Takibi</Text>
          <Text className="font-sans text-xs text-text-secondary">
            {((summary?.waterConsumedMl ?? 0) / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} /{" "}
            {((summary?.waterTargetMl ?? 0) / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} L
          </Text>
        </View>
        <View className="h-2 overflow-hidden rounded-full bg-bg-elevated">
          <View
            className="h-full rounded-full bg-accent-gold"
            style={{ width: `${Math.min(100, summary?.waterCompletionPct ?? 0)}%` }}
          />
        </View>
        <View className="flex-row gap-2">
          {WATER_STEPS.map((ml) => (
            <Pressable
              key={ml}
              disabled={water.isPending}
              onPress={() => water.mutate(ml)}
              className="flex-1 items-center rounded-full border border-border-soft bg-bg-canvas py-2.5 active:bg-bg-elevated"
            >
              <Text className="font-sans-medium text-sm text-accent-gold-dark">+{ml} ml</Text>
            </Pressable>
          ))}
        </View>
        <ErrorText error={water.error} />
      </Card>
    </Screen>
  );
}
