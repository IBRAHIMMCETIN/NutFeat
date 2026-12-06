import { Feather } from "@expo/vector-icons";
import {
  DEFAULT_SLEEP_TARGET_HOURS,
  DEFAULT_STEPS_TARGET,
  SLEEP_QUICK_STEP_HOURS,
  STEPS_QUICK_ADD,
} from "@nutfeat/shared";
import { Link, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Keyboard, Pressable, Text, TextInput, View } from "react-native";
import { CalorieGauge } from "../../components/CalorieGauge";
import { DietitianComment, ReviewBadge } from "../../components/Review";
import { GaugeCardSkeleton, MealRowSkeleton } from "../../components/Skeleton";
import { SwipeMealRow } from "../../components/SwipeMealRow";
import { Body, Card, ErrorText, MacroBar, ProgressBar, Screen } from "../../components/ui";
import { useAuth } from "../../lib/auth";
import {
  catalogItems,
  useAddWater,
  useQuickPlanLog,
  useSetSleep,
  useSetSteps,
} from "../../lib/day-mutations";
import { greetingFor, longDateTr, mealLabel, nextMeal } from "../../lib/day";
import {
  useActivePlan,
  useAppointments,
  useMe,
  useNotifications,
  useToday,
  useUnreadMessages,
} from "../../lib/queries";
import { useHealthSync } from "../../lib/health";
import { NextAppointmentCard } from "../../components/NextAppointmentCard";
import { Avatar } from "../../components/Avatar";
import { BrandBar } from "../../components/Brand";

const WATER_STEPS = [200, 250, 500] as const;
const stepsFmt = (n: number) => n.toLocaleString("tr-TR");
const hoursFmt = (h: number) => h.toLocaleString("tr-TR", { maximumFractionDigits: 1 });
const liters = (ml: number) =>
  (ml / 1000).toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default function HomeScreen() {
  const { state } = useAuth();
  const router = useRouter();
  const me = useMe();
  const plan = useActivePlan();
  const today = useToday();
  const quickLog = useQuickPlanLog();
  const water = useAddWater();
  const now = new Date();

  const profile = me.data?.profile as { fullName?: string } | null;
  const dietitian = me.data?.dietitian ?? null;
  const unread = useNotifications().data?.unreadCount ?? 0;
  const appointments = useAppointments();
  const nextAppointment = appointments.data?.next ?? null;
  const unreadMessages = useUnreadMessages();
  const unreadMsg = unreadMessages.data ?? 0;
  const health = useHealthSync();
  const [refreshing, setRefreshing] = useState(false);

  // Ana ekran açıldığında (bağlantı aktifse) cihazdaki adım ve uykuyu bir kez senkronize et.
  const syncedOnOpen = useRef(false);
  const todayData = today.data;
  const todayLoaded = today.isSuccess;
  useEffect(() => {
    if (!health.enabled || !todayLoaded || syncedOnOpen.current) return;
    syncedOnOpen.current = true;
    void health.sync({ steps: todayData?.summary?.steps, sleep: todayData?.sleep });
  }, [health, todayLoaded, todayData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const [day] = await Promise.all([
        today.refetch(),
        plan.refetch(),
        me.refetch(),
        appointments.refetch(),
        unreadMessages.refetch(),
      ]);
      // Yenilemede de cihaz adımı/uykusu okunur; büyük adım ve elle girilen uyku korunur.
      await health.sync({ steps: day.data?.summary?.steps, sleep: day.data?.sleep });
    } finally {
      setRefreshing(false);
    }
  }, [today, plan, me, appointments, unreadMessages, health]);
  const firstName = (profile?.fullName ?? (state.status === "signedIn" ? state.user.name : "")).split(" ")[0];
  const summary = today.data?.summary;
  const upcoming = plan.data ? nextMeal(plan.data, now) : null;
  const loggedTypes = new Map((today.data?.meals ?? []).map((m) => [m.mealType, m]));

  return (
    <Screen refreshing={refreshing} onRefresh={() => void onRefresh()}>
      <BrandBar />
      <View className="flex-row items-center gap-3">
        <Pressable onPress={() => router.push("/profile")} accessibilityLabel="Profilim">
          <Avatar name={profile?.fullName ?? firstName ?? "N"} uri={me.data?.avatarUrl} size="md" />
        </Pressable>
        <View className="flex-1">
          <Text className="font-serif text-2xl text-text-primary">
            {greetingFor(now)}, {firstName}
          </Text>
          <Body className="text-xs">{longDateTr(now)}</Body>
        </View>
        <Pressable
          onPress={() => router.push("/messages")}
          hitSlop={10}
          accessibilityLabel={`Diyetisyenime Yaz${unreadMsg ? ` (${unreadMsg} yeni mesaj)` : ""}`}
          className="p-1"
        >
          <Feather name="message-circle" size={22} color="#B89356" />
          {unreadMsg > 0 && (
            <View className="absolute -right-0.5 -top-0.5 h-4 min-w-4 items-center justify-center rounded-full bg-accent-gold-dark px-1">
              <Text className="font-sans-semibold text-[10px] text-white">
                {unreadMsg > 9 ? "9+" : unreadMsg}
              </Text>
            </View>
          )}
        </Pressable>
        <Pressable
          onPress={() => router.push("/notifications")}
          hitSlop={10}
          accessibilityLabel={`Bildirimler${unread ? ` (${unread} okunmamış)` : ""}`}
          className="p-1"
        >
          <Feather name="bell" size={22} color="#B89356" />
          {unread > 0 && (
            <View className="absolute -right-0.5 -top-0.5 h-4 min-w-4 items-center justify-center rounded-full bg-accent-gold-dark px-1">
              <Text className="font-sans-semibold text-[10px] text-white">{unread > 9 ? "9+" : unread}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {dietitian && (
        <Card className="flex-row items-center gap-3 py-4">
          <Avatar name={dietitian.name} uri={dietitian.avatarUrl} size="md" />
          <View className="flex-1">
            <Text className="font-sans text-[11px] uppercase tracking-[1.5px] text-accent-gold-dark">
              Diyetisyeniniz
            </Text>
            <Text className="font-serif text-lg text-text-primary">{dietitian.name}</Text>
            {(dietitian.title || dietitian.clinicName) && (
              <Body className="text-xs">
                {[dietitian.title, dietitian.clinicName].filter(Boolean).join(" · ")}
              </Body>
            )}
          </View>
          <Pressable
            onPress={() => router.push("/messages")}
            accessibilityLabel="Diyetisyenime Yaz"
            className="flex-row items-center gap-1.5 rounded-full border border-champagne-gold/60 bg-ivory px-3 py-2 active:bg-champagne"
          >
            <Feather name="edit-3" size={14} color="#9C7A47" />
            <Text className="font-sans-medium text-xs text-champagne-gold">Yaz</Text>
            {unreadMsg > 0 && <View className="h-2 w-2 rounded-full bg-status-danger" />}
          </Pressable>
        </Card>
      )}

      {nextAppointment && <NextAppointmentCard appointment={nextAppointment} />}

      <ErrorText error={me.error ?? plan.error ?? today.error} />

      {today.isLoading ? (
        <GaugeCardSkeleton />
      ) : (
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
      )}

      {plan.isLoading ? (
        <MealRowSkeleton />
      ) : (
        <Card className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="font-serif text-lg text-text-primary">Günlük Öğünlerim</Text>
            <Link href="/meals" asChild>
              <Pressable>
                <Text className="font-sans-medium text-xs text-champagne-gold">Tümünü gör</Text>
              </Pressable>
            </Link>
          </View>
          {plan.data === null && (
            <Body>Diyetisyeniniz planınızı yayınladığında öğünleriniz burada görünecek.</Body>
          )}
          {plan.data && (
            <Body className="text-[11px]">
              İpucu: Plana uygun yediğiniz öğünü sağa kaydırarak tek hareketle kaydedin.
            </Body>
          )}
          {plan.data?.meals.map((meal) => {
            const logged = loggedTypes.get(meal.type);
            const isNext = !logged && upcoming?.type === meal.type;
            const comments = (today.data?.meals ?? []).filter(
              (m) => m.mealType === meal.type && m.dietitianComment,
            );
            return (
              <View key={meal.type} className="gap-2">
                <SwipeMealRow
                  enabled={!logged && catalogItems(meal).length > 0}
                  onConfirm={() => quickLog.mutate(meal)}
                >
                  <Pressable
                    onPress={() => router.push({ pathname: "/meal-log", params: { mealType: meal.type } })}
                    className={`flex-row items-center gap-3 rounded-2xl border px-4 py-3 active:opacity-80 ${isNext ? "border-champagne-gold bg-champagne" : "border-hairline bg-ivory"}`}
                  >
                    <Text className="w-12 font-sans-semibold text-sm tabular-nums text-champagne-gold">
                      {meal.scheduledTime}
                    </Text>
                    <View className="flex-1">
                      <Text className="font-serif text-base text-text-primary">{mealLabel(meal)}</Text>
                      {logged ? (
                        <Body className="text-xs tabular-nums">
                          {logged.totals.kcal} kcal ·{" "}
                          {logged.reviewStatus === "REVIEWED"
                            ? "Diyetisyen onayladı"
                            : logged.reviewStatus === "NEEDS_REVISION"
                              ? "Diyetisyen uyarısı"
                              : "İnceleme bekliyor"}
                        </Body>
                      ) : (
                        <Body className="text-xs tabular-nums">Hedef {meal.targetKcal} kcal</Body>
                      )}
                    </View>
                    {logged ? (
                      <Feather name="check-circle" size={20} color="#7A9178" />
                    ) : (
                      <Feather name="plus-circle" size={20} color="#B89356" />
                    )}
                  </Pressable>
                </SwipeMealRow>
                {/* Diyetisyen onay/uyarı yorumu ilgili öğün satırının hemen altında (sonraki öğünden önce). */}
                {comments.map((m) => (
                  <View key={`c-${m.mealId}`} className="ml-3 gap-2 border-l border-hairline pl-3">
                    <ReviewBadge status={m.reviewStatus} compact />
                    <DietitianComment comment={m.dietitianComment!} status={m.reviewStatus} />
                  </View>
                ))}
              </View>
            );
          })}
        </Card>
      )}

      <Card className="gap-4">
        <View className="flex-row items-end justify-between">
          <Text className="font-serif text-lg text-text-primary">Akıllı Su Takibi</Text>
          <Text className="font-sans text-xs tabular-nums text-text-secondary">
            {liters(summary?.waterConsumedMl ?? 0)} / {liters(summary?.waterTargetMl ?? 0)} L
          </Text>
        </View>
        <ProgressBar
          current={summary?.waterConsumedMl ?? 0}
          target={summary?.waterTargetMl ?? 0}
          accessibilityLabel="Su hedefi ilerlemesi"
        />
        <View className="flex-row gap-2">
          {WATER_STEPS.map((ml) => (
            <Pressable
              key={ml}
              onPress={() => water.mutate(ml)}
              className="flex-1 items-center rounded-full border border-hairline bg-ivory py-2.5 active:bg-champagne"
            >
              <Text className="font-sans-medium text-sm tabular-nums text-champagne-gold">+{ml} ml</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <StepsCard
        steps={summary?.steps ?? 0}
        target={summary?.targetSteps || DEFAULT_STEPS_TARGET}
        syncedFrom={health.enabled ? health.providerName : null}
      />

      <SleepCard
        hours={summary?.sleepDurationHours ?? null}
        target={summary?.targetSleepHours || DEFAULT_SLEEP_TARGET_HOURS}
        syncedFrom={
          health.enabled && today.data?.sleep?.source === "HEALTH_SYNC" ? health.providerName : null
        }
      />
    </Screen>
  );
}

/**
 * Uyku takibi: diyetisyen hedefi (varsayılan 7,5 sa) ve gerçekleşen süre düz ilerleme çubuğuyla
 * (hedefe ulaşınca yeşil); −0,5 / +0,5 sa hızlı butonları ve manuel saat girişi.
 */
function SleepCard({
  hours,
  target,
  syncedFrom,
}: {
  hours: number | null;
  target: number;
  /** Bu gecenin değeri sağlık uygulamasından geldiyse adı. */
  syncedFrom: string | null;
}) {
  const setSleep = useSetSleep();
  const [draft, setDraft] = useState("");
  const current = hours ?? 0;
  const step = (delta: number) => setSleep.mutate(Math.min(24, Math.max(0, current + delta)));
  const save = () => {
    const n = Number(draft.replace(",", ".").replace(/[^\d.]/g, ""));
    if (!draft.trim() || !Number.isFinite(n) || n < 0 || n > 24) return;
    Keyboard.dismiss();
    setSleep.mutate(Math.round(n * 10) / 10);
    setDraft("");
  };
  const reached = hours !== null && hours >= target;
  return (
    <Card className="gap-4">
      <View className="flex-row items-end justify-between">
        <Text className="font-serif text-lg text-text-primary">Uyku Takibi</Text>
        <Text className="font-sans text-xs tabular-nums text-text-secondary">
          {hours === null ? "—" : hoursFmt(hours)} / {hoursFmt(target)} sa
        </Text>
      </View>
      <ProgressBar current={current} target={target} accessibilityLabel="Uyku hedefi ilerlemesi" />
      <Body className="text-[11px]">
        {reached
          ? "Uyku hedefinize ulaştınız, harika!"
          : syncedFrom
            ? `Dün geceki uykunuz ${syncedFrom} üzerinden alındı. Düzeltirseniz sizin değeriniz korunur.`
            : "Dün gece kaç saat uyuduğunuzu girin."}
      </Body>
      <View className="flex-row gap-2">
        {[-SLEEP_QUICK_STEP_HOURS, SLEEP_QUICK_STEP_HOURS].map((d) => (
          <Pressable
            key={d}
            onPress={() => step(d)}
            disabled={d < 0 && current <= 0}
            accessibilityLabel={`Uykuyu ${hoursFmt(Math.abs(d))} saat ${d < 0 ? "azalt" : "artır"}`}
            className={`flex-1 items-center rounded-full border border-hairline bg-ivory py-2.5 active:bg-champagne ${d < 0 && current <= 0 ? "opacity-40" : ""}`}
          >
            <Text className="font-sans-medium text-sm tabular-nums text-champagne-gold">
              {d < 0 ? "−" : "+"}
              {hoursFmt(Math.abs(d))} sa
            </Text>
          </Pressable>
        ))}
      </View>
      <View className="flex-row items-center gap-2">
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={save}
          keyboardType="decimal-pad"
          returnKeyType="done"
          maxLength={4}
          placeholder="Uyku süresi (ör. 7,5)"
          placeholderTextColor="#6B605680"
          accessibilityLabel="Dün geceki uyku süresi (saat)"
          className="flex-1 rounded-full border border-hairline bg-offwhite px-4 py-2.5 font-sans text-sm tabular-nums text-text-primary"
        />
        <Pressable
          onPress={save}
          disabled={!draft.trim()}
          className={`rounded-full bg-accent-gold-dark px-5 py-2.5 ${draft.trim() ? "active:opacity-80" : "opacity-40"}`}
        >
          <Text className="font-sans-medium text-sm text-white">Kaydet</Text>
        </Pressable>
      </View>
    </Card>
  );
}

/** Günlük adım: +1.000 / +2.500 hızlı artış, manuel toplam girişi ve hedef ilerleme çubuğu. */
function StepsCard({
  steps,
  target,
  syncedFrom,
}: {
  steps: number;
  target: number;
  /** Sağlık uygulaması bağlıysa adı (otomatik senkron bilgisi). */
  syncedFrom: string | null;
}) {
  const setSteps = useSetSteps();
  const [draft, setDraft] = useState("");
  const save = () => {
    const n = Number(draft.replace(/\D/g, ""));
    if (!draft.trim() || !Number.isFinite(n) || n > 100000) return;
    Keyboard.dismiss();
    setSteps.mutate(n);
    setDraft("");
  };
  return (
    <Card className="gap-4">
      <View className="flex-row items-end justify-between">
        <Text className="font-serif text-lg text-text-primary">Günlük Adım</Text>
        <Text className="font-sans text-xs tabular-nums text-text-secondary">
          {stepsFmt(steps)} / {stepsFmt(target)} adım
        </Text>
      </View>
      <ProgressBar current={steps} target={target} accessibilityLabel="Adım hedefi ilerlemesi" />
      {syncedFrom && (
        <Body className="text-[11px]">
          {syncedFrom} ile otomatik senkronize ediliyor (aşağı çekerek yenileyin). Manuel girdiğiniz daha
          yüksek değer korunur.
        </Body>
      )}
      <View className="flex-row gap-2">
        {STEPS_QUICK_ADD.map((n) => (
          <Pressable
            key={n}
            onPress={() => setSteps.mutate(Math.min(100000, steps + n))}
            accessibilityLabel={`${stepsFmt(n)} adım ekle`}
            className="flex-1 items-center rounded-full border border-hairline bg-ivory py-2.5 active:bg-champagne"
          >
            <Text className="font-sans-medium text-sm tabular-nums text-champagne-gold">+{stepsFmt(n)}</Text>
          </Pressable>
        ))}
      </View>
      <View className="flex-row items-center gap-2">
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={save}
          keyboardType="number-pad"
          returnKeyType="done"
          maxLength={6}
          placeholder="Toplam adım (ör. 7450)"
          placeholderTextColor="#6B605680"
          accessibilityLabel="Bugünkü toplam adım sayısı"
          className="flex-1 rounded-full border border-hairline bg-offwhite px-4 py-2.5 font-sans text-sm tabular-nums text-text-primary"
        />
        <Pressable
          onPress={save}
          disabled={!draft.trim()}
          className={`rounded-full bg-accent-gold-dark px-5 py-2.5 ${draft.trim() ? "active:opacity-80" : "opacity-40"}`}
        >
          <Text className="font-sans-medium text-sm text-white">Kaydet</Text>
        </Pressable>
      </View>
    </Card>
  );
}
