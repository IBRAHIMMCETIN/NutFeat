import { MEAL_TYPE_LABELS_TR, type DietPlan } from "@nutfeat/shared";
import { Clock } from "lucide-react";
import { fmtInt } from "../lib/format";

/** Aktif diyet planının öğün saatleri ve öğün kalori hedefleriyle okunur görünümü. */
export function PlanView({ plan }: { plan: DietPlan }) {
  return (
    <div className="space-y-3">
      {plan.meals.map((meal) => (
        <div key={meal.type} className="rounded-xl border border-border-soft bg-bg-canvas/70 px-4 py-3">
          <div className="flex items-center justify-between">
            <p className="font-serif text-base text-text-primary">{MEAL_TYPE_LABELS_TR[meal.type]}</p>
            <div className="flex items-center gap-3 text-xs text-text-secondary">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-accent-gold" /> {meal.scheduledTime}
              </span>
              <span className="num rounded-full bg-bg-elevated px-2 py-0.5 text-accent-gold-dark">
                {fmtInt(meal.targetKcal)} kcal
              </span>
            </div>
          </div>
          {meal.items.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-sm text-text-secondary">
              {meal.items.map((item, i) => (
                <li key={i} className="flex justify-between gap-4">
                  <span>{item.name}</span>
                  <span className="num">{fmtInt(item.grams)} g</span>
                </li>
              ))}
            </ul>
          )}
          {meal.note && <p className="mt-2 text-xs italic text-text-secondary">{meal.note}</p>}
        </div>
      ))}
    </div>
  );
}
