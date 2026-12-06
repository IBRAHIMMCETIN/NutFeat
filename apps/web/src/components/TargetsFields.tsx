import { DEFAULT_STEPS_TARGET, type DailyTargets } from "@nutfeat/shared";
import { Field } from "./ui";

type FieldDef = { key: keyof DailyTargets; label: string; step?: number; placeholder?: string };

const FIELDS: FieldDef[] = [
  { key: "kcal", label: "Kalori (kcal)" },
  { key: "protein", label: "Protein (g)", step: 0.1 },
  { key: "carbs", label: "Karbonhidrat (g)", step: 0.1 },
  { key: "fat", label: "Yağ (g)", step: 0.1 },
  { key: "waterMl", label: "Su (ml)" },
  { key: "sleepHours", label: "Uyku (saat)", step: 0.25 },
];

/** Adım hedefi danışan profiline aittir (diyet planı hedeflerinde gösterilmez). */
const STEPS_FIELD: FieldDef = {
  key: "steps",
  label: "Adım (günlük)",
  step: 500,
  placeholder: String(DEFAULT_STEPS_TARGET),
};

/** Günlük kalori/makro/su/uyku (+ isteğe bağlı adım) hedef alanları. */
export function TargetsFields({
  value,
  onChange,
  withSteps = false,
}: {
  value: DailyTargets;
  onChange: (next: DailyTargets) => void;
  withSteps?: boolean;
}) {
  const fields = withSteps ? [...FIELDS, STEPS_FIELD] : FIELDS;
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
      {fields.map(({ key, label, step, placeholder }) => (
        <Field key={key} label={label}>
          <input
            className="input num"
            type="number"
            min={0}
            step={step ?? 1}
            placeholder={placeholder}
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
  steps: DEFAULT_STEPS_TARGET,
};
