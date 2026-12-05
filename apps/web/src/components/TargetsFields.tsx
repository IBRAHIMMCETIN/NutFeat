import type { DailyTargets } from "@nutfeat/shared";
import { Field } from "./ui";

const FIELDS: { key: keyof DailyTargets; label: string; step?: number }[] = [
  { key: "kcal", label: "Kalori (kcal)" },
  { key: "protein", label: "Protein (g)", step: 0.1 },
  { key: "carbs", label: "Karbonhidrat (g)", step: 0.1 },
  { key: "fat", label: "Yağ (g)", step: 0.1 },
  { key: "waterMl", label: "Su (ml)" },
  { key: "sleepHours", label: "Uyku (saat)", step: 0.25 },
];

/** Günlük kalori/makro/su/uyku hedef alanları. */
export function TargetsFields({
  value,
  onChange,
}: {
  value: DailyTargets;
  onChange: (next: DailyTargets) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
      {FIELDS.map(({ key, label, step }) => (
        <Field key={key} label={label}>
          <input
            className="input num"
            type="number"
            min={0}
            step={step ?? 1}
            value={value[key] ?? ""}
            onChange={(e) => {
              const n = e.target.value === "" ? undefined : Number(e.target.value);
              const next = { ...value } as Record<string, number | undefined>;
              if (n === undefined) delete next[key];
              else next[key] = n;
              onChange(next as DailyTargets);
            }}
          />
        </Field>
      ))}
    </div>
  );
}

export const DEFAULT_TARGETS: DailyTargets = {
  kcal: 1800,
  protein: 100,
  carbs: 180,
  fat: 60,
  waterMl: 2500,
  sleepHours: 7.5,
};
