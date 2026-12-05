import type { Food } from "@nutfeat/shared";

/**
 * Besin seçiminde çiğ/pişmiş/hazır etiketi. Çiğ ağırlık standardı gereği pişirilecek besinlerde
 * altın çerçeveli "Çiğ" rozeti gösterilir; danışan gramajı pişirmeden önce tartar.
 */
export function FoodStateBadge({ food }: { food: Pick<Food, "weightState" | "requiresCooking"> }) {
  if (food.weightState === "COOKED") {
    return (
      <span className="rounded-full border border-status-warning/50 bg-status-warning/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-status-warning">
        Pişmiş
      </span>
    );
  }
  if (food.requiresCooking) {
    return (
      <span className="rounded-full border border-accent-gold bg-bg-elevated px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent-gold-dark">
        Çiğ
      </span>
    );
  }
  return (
    <span className="rounded-full border border-status-success/40 bg-status-success/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-status-success">
      Hazır
    </span>
  );
}
