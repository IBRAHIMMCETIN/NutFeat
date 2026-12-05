/**
 * NutFeat "Soft & Luxury" renk paleti.
 * Web (Tailwind) ve mobil (NativeWind) temaları bu tek kaynaktan beslenir.
 */
export const colors = {
  "bg-canvas": "#FDFBF7",
  "bg-surface": "#FAF6F0",
  "bg-elevated": "#F4EDE2",
  "accent-gold": "#C5A87C",
  "accent-gold-dark": "#9C7A47",
  "text-primary": "#2B241E",
  "text-secondary": "#6B6056",
  "border-soft": "#EAE0D2",
  "status-success": "#7A9178",
  "status-warning": "#C99A5B",
  "status-danger": "#B86B63",
} as const;

export type ColorToken = keyof typeof colors;

/** Tailwind `theme.extend.colors` içine doğrudan verilebilecek iç içe yapı. */
export const tailwindColors = {
  bg: {
    canvas: colors["bg-canvas"],
    surface: colors["bg-surface"],
    elevated: colors["bg-elevated"],
  },
  accent: {
    gold: colors["accent-gold"],
    "gold-dark": colors["accent-gold-dark"],
  },
  text: {
    primary: colors["text-primary"],
    secondary: colors["text-secondary"],
  },
  border: {
    soft: colors["border-soft"],
  },
  status: {
    success: colors["status-success"],
    warning: colors["status-warning"],
    danger: colors["status-danger"],
  },
} as const;
