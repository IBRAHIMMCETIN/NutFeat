import { MEAL_TYPE_LABELS_TR, type DietPlan, type PlannedMeal } from "@nutfeat/shared";

/** "HH:mm" → dakika. */
const minutes = (hhmm: string) => {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Şu anki saate göre sıradaki öğün (gün bittiyse null). */
export function nextMeal(plan: Pick<DietPlan, "meals">, now: Date): PlannedMeal | null {
  const current = now.getHours() * 60 + now.getMinutes();
  return plan.meals.find((m) => minutes(m.scheduledTime) >= current) ?? null;
}

export const mealLabel = (meal: Pick<PlannedMeal, "type">) => MEAL_TYPE_LABELS_TR[meal.type];

export function greetingFor(date: Date): string {
  const h = date.getHours();
  if (h < 12) return "Günaydın";
  if (h < 18) return "Merhaba";
  return "İyi akşamlar";
}

export function longDateTr(date: Date): string {
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long" }).format(date);
}
