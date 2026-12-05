import { foodMeasureOf, portionOptionLabel } from "@nutfeat/shared";
import { effectiveGrams, type DraftItem } from "../lib/plan-math";

/**
 * Gram veya Adet + Boyut girişi. Porsiyonu tanımlı besinlerde (yumurta, meyve, ekmek, zeytin…)
 * birim seçici açılır; seçilen boyutun gramı katalogdan gelir.
 */
export function AmountInput({
  item,
  onChange,
}: {
  item: Pick<DraftItem, "food" | "grams" | "portion">;
  onChange: (patch: Pick<DraftItem, "grams" | "portion">) => void;
}) {
  const portions = item.food.portions ?? [];
  const mode = item.portion ? item.portion.key : "g";

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {item.portion ? (
        <input
          className="input num w-16 py-1.5 text-right"
          type="number"
          min={0.5}
          step={0.5}
          aria-label={`${item.food.displayLabel} adet`}
          value={item.portion.count}
          onChange={(e) =>
            onChange({
              grams: item.grams,
              portion: { key: item.portion!.key, count: Number(e.target.value) },
            })
          }
        />
      ) : (
        <input
          className="input num w-20 py-1.5 text-right"
          type="number"
          min={1}
          aria-label={`${item.food.displayLabel} gramaj`}
          value={item.grams}
          onChange={(e) => onChange({ grams: Number(e.target.value), portion: null })}
        />
      )}
      {portions.length > 0 ? (
        <select
          className="input w-auto py-1.5 pr-8 text-xs"
          aria-label={`${item.food.displayLabel} birim`}
          value={mode}
          onChange={(e) => {
            const key = e.target.value;
            if (key === "g") {
              // Adet → g: mevcut porsiyonun gram karşılığı korunur.
              onChange({ grams: Math.round(effectiveGrams(item)) || item.grams, portion: null });
            } else {
              // g → Adet/Boyut: miktar otomatik 1; boyutlar arası geçişte adet korunur.
              onChange({ grams: item.grams, portion: { key, count: item.portion ? item.portion.count : 1 } });
            }
          }}
        >
          <option value="g">{foodMeasureOf(item.food)}</option>
          {portions.map((p) => (
            <option key={p.key} value={p.key}>
              {portionOptionLabel(item.food, p)}
            </option>
          ))}
        </select>
      ) : (
        <span className="text-xs text-text-secondary">{foodMeasureOf(item.food)}</span>
      )}
    </div>
  );
}
