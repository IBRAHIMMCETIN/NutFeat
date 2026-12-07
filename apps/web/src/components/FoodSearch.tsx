import type { DietaryConflict, Food } from "@nutfeat/shared";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { foodMeasureOf, formatMacroLine } from "@nutfeat/shared";
import { useApi } from "../lib/auth";
import { DietaryConflictBadge } from "./DietaryInfo";
import { FoodStateBadge } from "./FoodStateBadge";

function useDebounced<T>(value: T, ms = 250): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Besin arama kutusu: sonuçlar çiğ/hazır/pişmiş rozeti ve 100 g değerleriyle listelenir. */
export function FoodSearch({
  onSelect,
  autoFocus,
  conflictsOf,
}: {
  onSelect: (food: Food) => void;
  autoFocus?: boolean;
  /** Verilirse sonuçlarda danışanın alerjen/tercih/sevmediği besin eşleşmesi rozet olarak gösterilir. */
  conflictsOf?: (food: Food) => DietaryConflict[];
}) {
  const api = useApi();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const debounced = useDebounced(q.trim());
  const listId = useId();

  const { data, isFetching } = useQuery({
    queryKey: ["foods", debounced],
    queryFn: () => api.searchFoods(debounced, 12),
    enabled: debounced.length >= 2,
  });

  const results = debounced.length >= 2 ? (data?.items ?? []) : [];

  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-accent-gold"
        aria-hidden
      />
      <input
        className="input pl-9"
        placeholder="Besin ara (ör. tavuk, yulaf, basmati)…"
        value={q}
        autoFocus={autoFocus}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls={listId}
      />
      {open && debounced.length >= 2 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-2 max-h-80 w-full overflow-auto rounded-2xl border border-border-soft bg-bg-canvas p-1.5 shadow-soft"
        >
          {results.length === 0 && (
            <li className="px-3 py-3 text-sm text-text-secondary">
              {isFetching ? "Aranıyor…" : "Sonuç bulunamadı."}
            </li>
          )}
          {results.map((food) => (
            <li key={`${food.scope}-${food.foodId}`}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onSelect(food);
                  setQ("");
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-bg-elevated"
              >
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-text-primary">
                      {food.displayLabel}
                    </span>
                    <FoodStateBadge food={food} />
                    {conflictsOf && <DietaryConflictBadge conflicts={conflictsOf(food)} />}
                    {food.scope === "TENANT" && (
                      <span className="text-[10px] uppercase tracking-wider text-text-secondary">Özel</span>
                    )}
                  </span>
                  <span className="num mt-0.5 block text-xs text-text-secondary">
                    100 {foodMeasureOf(food)}: {formatMacroLine(food.per100g)}
                  </span>
                </span>
                {food.defaultServingG && (
                  <span className="shrink-0 text-xs text-text-secondary">
                    {food.defaultServingG} {foodMeasureOf(food)}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
