import type { LucideIcon } from "lucide-react";

/** Üst KPI kartı: küçük etiket, sağ üstte altın ikon rozeti ve büyük serif rakam. */
export function KpiCard({
  label,
  value,
  icon: Icon,
  hint,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  hint?: string;
}) {
  return (
    <div className="card relative overflow-hidden px-6 py-5">
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-accent-gold/10 blur-2xl" />
      <div className="flex items-start justify-between">
        <p className="text-sm text-text-secondary">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-bg-elevated ring-1 ring-border-soft">
          <Icon className="h-4 w-4 text-accent-gold-dark" strokeWidth={1.7} aria-hidden />
        </span>
      </div>
      <p className="num mt-3 font-serif text-5xl leading-none text-text-primary">{value}</p>
      {hint && <p className="mt-3 text-xs text-text-secondary">{hint}</p>}
    </div>
  );
}
