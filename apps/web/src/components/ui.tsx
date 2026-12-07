import { Loader2 } from "lucide-react";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent-gold-dark text-white shadow-soft hover:bg-[#8a6b3d] disabled:bg-accent-gold-dark/50",
  secondary:
    "border border-accent-gold/60 bg-bg-surface text-accent-gold-dark hover:bg-bg-elevated disabled:opacity-50",
  ghost: "text-text-secondary hover:bg-bg-elevated hover:text-text-primary disabled:opacity-50",
};

export function Button({
  variant = "primary",
  loading = false,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition lg:min-h-0 ${VARIANTS[variant]} ${className}`}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return <section className={`card ${className}`}>{children}</section>;
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <h2 className="min-w-0 font-serif text-xl text-text-primary">{children}</h2>
      {action && <div className="ml-auto flex min-w-0 max-w-full flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-full">
        {eyebrow && (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent-gold-dark">
            {eyebrow}
          </p>
        )}
        <h1 className="break-words font-serif text-3xl text-text-primary md:text-4xl">{title}</h1>
      </div>
      {action}
    </header>
  );
}

const TONES = {
  success: "bg-status-success",
  warning: "bg-status-warning",
  danger: "bg-status-danger",
  muted: "bg-border-soft",
  gold: "bg-champagne-gold",
} as const;

/** İnce, yuvarlak uçlu ilerleme çubuğu (makro/uyum/su). */
export function ProgressBar({
  value,
  tone = "gold",
  label,
}: {
  value: number | null | undefined;
  tone?: keyof typeof TONES;
  label?: string;
}) {
  const pct = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-champagne"
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className={`h-full rounded-full ${TONES[tone]} spring-width`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-text-secondary/80">{hint}</span>}
    </label>
  );
}

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-soft bg-bg-canvas/60 px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-bg-elevated text-accent-gold-dark">
        {icon}
      </div>
      <p className="font-serif text-lg text-text-primary">{title}</p>
      {children && <div className="mt-2 max-w-md text-sm text-text-secondary">{children}</div>}
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  const message = error instanceof Error ? error.message : "Beklenmeyen bir hata oluştu.";
  return (
    <p
      role="alert"
      className="rounded-xl border border-status-danger/30 bg-status-danger/10 px-3.5 py-2.5 text-sm text-status-danger"
    >
      {message}
    </p>
  );
}

/** Profil fotoğrafı varsa görsel, yoksa (veya yüklenemezse) baş harf rozeti. */
export function Avatar({
  name,
  size = "md",
  src,
}: {
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  src?: string | null;
}) {
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-14 w-14 text-lg",
    xl: "h-24 w-24 text-3xl",
  };
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        onError={() => setFailed(true)}
        className={`inline-block shrink-0 rounded-full object-cover ring-1 ring-border-soft ${sizes[size]}`}
      />
    );
  }
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toLocaleUpperCase("tr-TR"))
    .join("");
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-bg-elevated to-accent-gold/40 font-serif text-accent-gold-dark ring-1 ring-border-soft ${sizes[size]}`}
      aria-hidden
    >
      {letters}
    </span>
  );
}
