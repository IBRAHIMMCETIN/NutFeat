import { sumMacroTotals, type MacroTotals, type PlannedMeal } from "@nutfeat/shared";
import type { DayView } from "@nutfeat/shared/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import { useAuth } from "./auth";
import { errorHaptic, successHaptic, tapHaptic } from "./haptics";
import {
  withOptimisticMeal,
  withOptimisticSleep,
  withOptimisticSteps,
  withOptimisticWater,
} from "./optimistic";
import { todayIso, useClientId } from "./queries";

/** Plandaki öğünün katalog besinleri (foodId'li kalemler) — hızlı onayla kaydedilebilecek olanlar. */
export function catalogItems(meal: PlannedMeal) {
  return meal.items.filter((i): i is typeof i & { foodId: string } => !!i.foodId);
}

function plannedTotals(meal: PlannedMeal): MacroTotals {
  return meal.totals ?? sumMacroTotals(meal.items.flatMap((i) => (i.macros ? [i.macros] : [])));
}

function useDayCache() {
  const qc = useQueryClient();
  const clientId = useClientId();
  const key = ["day", clientId, todayIso()];
  return {
    qc,
    key,
    async snapshot() {
      await qc.cancelQueries({ queryKey: key });
      return qc.getQueryData<DayView>(key);
    },
    set(update: (day: DayView) => DayView) {
      qc.setQueryData<DayView>(key, (day) => (day ? update(day) : day));
    },
    restore(previous: DayView | undefined) {
      if (previous) qc.setQueryData(key, previous);
    },
    settle() {
      void qc.invalidateQueries({ queryKey: ["day"] });
      void qc.invalidateQueries({ queryKey: ["mealLogs"] });
    },
  };
}

/**
 * Kaydırarak "Plana Uygun Tükettim": plandaki besin ve gramajlarla öğün kaydı.
 * Arayüz API cevabını beklemeden güncellenir; hata olursa eski hâline döner.
 */
export function useQuickPlanLog() {
  const { api } = useAuth();
  const cache = useDayCache();
  return useMutation({
    mutationFn: (meal: PlannedMeal) =>
      api.upsertMealLog({
        date: todayIso(),
        mealType: meal.type,
        items: catalogItems(meal).map((i) => ({ foodId: i.foodId, grams: i.grams })),
        clientNote: "Plana uygun tüketildi.",
      }),
    onMutate: async (meal) => {
      const previous = await cache.snapshot();
      cache.set((day) =>
        withOptimisticMeal(day, {
          mealId: `tmp-${meal.type}-${Date.now()}`,
          mealType: meal.type,
          totals: plannedTotals(meal),
          items: [],
        }),
      );
      successHaptic();
      return { previous };
    },
    onError: (err, _meal, ctx) => {
      cache.restore(ctx?.previous);
      errorHaptic();
      Alert.alert("Öğün kaydedilemedi", err instanceof Error ? err.message : "Lütfen tekrar deneyin.");
    },
    onSettled: () => cache.settle(),
  });
}

/** Tek dokunuşla su ekleme (optimistic). */
export function useAddWater() {
  const { api } = useAuth();
  const clientId = useClientId();
  const cache = useDayCache();
  return useMutation({
    mutationFn: (amountMl: number) => api.addWater(clientId, todayIso(), { amountMl }),
    onMutate: async (amountMl) => {
      const previous = await cache.snapshot();
      cache.set((day) => withOptimisticWater(day, amountMl));
      tapHaptic();
      return { previous };
    },
    onError: (err, _ml, ctx) => {
      cache.restore(ctx?.previous);
      errorHaptic();
      Alert.alert("Su kaydı eklenemedi", err instanceof Error ? err.message : "Lütfen tekrar deneyin.");
    },
    onSettled: () => cache.settle(),
  });
}

/** Günün toplam adımını kaydeder (optimistic); hızlı artış butonları da yeni toplamı gönderir. */
export function useSetSteps() {
  const { api } = useAuth();
  const clientId = useClientId();
  const cache = useDayCache();
  return useMutation({
    mutationFn: (steps: number) => api.upsertSteps(clientId, todayIso(), { steps }),
    onMutate: async (steps) => {
      const previous = await cache.snapshot();
      cache.set((day) => withOptimisticSteps(day, steps));
      tapHaptic();
      return { previous };
    },
    onError: (err, _steps, ctx) => {
      cache.restore(ctx?.previous);
      errorHaptic();
      Alert.alert("Adım kaydedilemedi", err instanceof Error ? err.message : "Lütfen tekrar deneyin.");
    },
    onSettled: () => cache.settle(),
  });
}

/** Uyku süresini (saat) kaydeder (optimistic); kalite gönderilmez, sunucu mevcut kaliteyi korur. */
export function useSetSleep() {
  const { api } = useAuth();
  const clientId = useClientId();
  const cache = useDayCache();
  return useMutation({
    mutationFn: (durationHours: number) =>
      api.upsertSleep(clientId, todayIso(), { durationHours, source: "MANUAL" }),
    onMutate: async (durationHours) => {
      const previous = await cache.snapshot();
      cache.set((day) => withOptimisticSleep(day, durationHours));
      tapHaptic();
      return { previous };
    },
    onError: (err, _hours, ctx) => {
      cache.restore(ctx?.previous);
      errorHaptic();
      Alert.alert("Uyku kaydedilemedi", err instanceof Error ? err.message : "Lütfen tekrar deneyin.");
    },
    onSettled: () => cache.settle(),
  });
}

export { useDayCache };
