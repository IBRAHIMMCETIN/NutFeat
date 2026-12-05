import { MEAL_TYPE_LABELS_TR, measureLabel, type DietPlan } from "@nutfeat/shared";
import { MacroLine } from "./MacroLine";
import { Clock } from "lucide-react";
import { fmtInt } from "../lib/format";

/** Aktif diyet planının öğün saatleri, öğün kalori hedefleri ve öğün bazlı makro toplamlarıyla görünümü. */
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
                Hedef {fmtInt(meal.targetKcal)} kcal
              </span>
            </div>
          </div>
          {meal.totals && (
            <MacroLine macros={meal.totals} className="mt-1.5 text-xs font-medium text-accent-gold-dark" />
          )}
          {meal.items.length > 0 && (
            <ul className="mt-2 space-y-1.5 text-sm">
              {meal.items.map((item, i) => (
                <li key={i}>
                  <div className="flex justify-between gap-4 text-text-primary">
                    <span className="min-w-0 flex-1 break-words">{item.name}</span>
                    <span className="num shrink-0 whitespace-nowrap text-text-secondary">
                      {fmtInt(item.grams)} {measureLabel(item)}
                    </span>
                  </div>
                  {item.macros && (
                    <MacroLine macros={item.macros} className="text-[11px] text-text-secondary" />
                  )}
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
