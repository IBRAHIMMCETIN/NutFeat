/**
 * Klinik Modu (diyetisyen) saf yardımcıları: danışan arama/filtreleme, kart özet ilerlemeleri,
 * göreli zaman, randevu gruplama ve form girdisi dönüşümleri. Vitest ile test edilir.
 */
import {
  DEFAULT_SLEEP_TARGET_HOURS,
  DEFAULT_STEPS_TARGET,
  NUTRITION_GOAL_LABELS_TR,
  type NutritionGoal,
} from "@nutfeat/shared";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** Türkçe duyarlı, aksan/şapka bağımsız arama anahtarı ("Şükrü" ~ "sukru"). */
export function searchKey(text: string): string {
  return text.toLocaleLowerCase("tr-TR").replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
}

/** "Az önce", "12 dk önce", "3 sa önce", "Dün", "4 gün önce", ≥ 30 gün → tarih; kayıt yoksa "Kayıt yok". */
export function relativeTimeTr(iso: string | null | undefined, now: Date): string {
  if (!iso) return "Kayıt yok";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "Kayıt yok";
  const diff = Math.max(0, now.getTime() - t);
  if (diff < MIN) return "Az önce";
  if (diff < HOUR) return `${Math.floor(diff / MIN)} dk önce`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)} sa önce`;
  const days = Math.floor(diff / DAY);
  if (days === 1) return "Dün";
  if (days < 30) return `${days} gün önce`;
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" }).format(new Date(t));
}

export const goalLabel = (goal: NutritionGoal | undefined) =>
  goal ? NUTRITION_GOAL_LABELS_TR[goal] : "Hedef yok";

export interface ClinicDayLike {
  waterConsumedMl: number;
  waterTargetMl: number;
  sleepDurationHours: number | null;
  steps?: number | null;
  targetSteps?: number | null;
  adherencePct: number | null;
}

export interface Progress {
  current: number;
  target: number;
  pct: number;
}

const pct = (current: number, target: number) =>
  target > 0 ? Math.min(100, Math.max(0, Math.round((current / target) * 100))) : 0;

/** Kart özeti: bugünkü su / adım / uyku ilerlemesi (kayıt yoksa sıfır ilerleme). */
export function dayProgress(
  day: ClinicDayLike | null | undefined,
  targets: { waterMl: number; steps?: number },
): { water: Progress; steps: Progress; sleep: Progress } {
  const waterTarget = day?.waterTargetMl || targets.waterMl;
  const stepsTarget = day?.targetSteps || targets.steps || DEFAULT_STEPS_TARGET;
  const water = day?.waterConsumedMl ?? 0;
  const steps = day?.steps ?? 0;
  const sleep = day?.sleepDurationHours ?? 0;
  return {
    water: { current: water, target: waterTarget, pct: pct(water, waterTarget) },
    steps: { current: steps, target: stepsTarget, pct: pct(steps, stepsTarget) },
    sleep: {
      current: sleep,
      target: DEFAULT_SLEEP_TARGET_HOURS,
      pct: pct(sleep, DEFAULT_SLEEP_TARGET_HOURS),
    },
  };
}

export type ClientFilter = "ALL" | "ACTIVE_TODAY" | "NEEDS_ATTENTION" | "LOW_ADHERENCE";

export const CLIENT_FILTERS: { key: ClientFilter; label: string }[] = [
  { key: "ALL", label: "Tümü" },
  { key: "ACTIVE_TODAY", label: "Bugün aktif" },
  { key: "NEEDS_ATTENTION", label: "Takip gerekli" },
  { key: "LOW_ADHERENCE", label: "Düşük uyum" },
];

/** "Takip gerekli": 3 günden uzun süredir hiçbir günlük kayıt yok. */
export const ATTENTION_AFTER_MS = 3 * DAY;
/** "Düşük uyum" eşiği (günlük uyum yüzdesi). */
export const LOW_ADHERENCE_PCT = 60;

export interface ClinicClientLike {
  fullName: string;
  email?: string;
  goal?: NutritionGoal;
  status?: string;
  day: ClinicDayLike | null;
  insights?: { lastActivityAt: string | null } | undefined;
}

/** Ad / e-posta / hedef etiketiyle arama + hızlı filtre. Sıralama: son aktivite yeni → eski, sonra ad. */
export function filterClients<T extends ClinicClientLike>(
  items: readonly T[],
  opts: { query: string; filter: ClientFilter; now: Date; today: string },
): T[] {
  const q = searchKey(opts.query);
  const last = (c: T) => c.insights?.lastActivityAt ?? null;
  return items
    .filter((c) => {
      if (q) {
        const hay = searchKey(`${c.fullName} ${c.email ?? ""} ${goalLabel(c.goal)}`);
        if (!q.split(/\s+/).every((part) => hay.includes(part))) return false;
      }
      switch (opts.filter) {
        case "ACTIVE_TODAY": {
          const at = last(c);
          return !!c.day || (!!at && at.slice(0, 10) >= opts.today);
        }
        case "NEEDS_ATTENTION": {
          const at = last(c);
          return !c.day && (!at || opts.now.getTime() - Date.parse(at) > ATTENTION_AFTER_MS);
        }
        case "LOW_ADHERENCE":
          return c.day?.adherencePct != null && c.day.adherencePct < LOW_ADHERENCE_PCT;
        default:
          return true;
      }
    })
    .sort((a, b) => {
      const la = last(a) ?? "";
      const lb = last(b) ?? "";
      if (la !== lb) return lb.localeCompare(la);
      return a.fullName.localeCompare(b.fullName, "tr-TR");
    });
}

export interface AppointmentLikeRow {
  scheduledAt: string;
  status: string;
}

/** Randevuları cihaz takvimine göre gruplar: bugün, yaklaşan (yarın ve sonrası), geçmiş (bugünden önce). */
export function groupAppointments<T extends AppointmentLikeRow>(
  items: readonly T[],
  now: Date,
): { today: T[]; upcoming: T[]; past: T[] } {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const end = start + DAY;
  const out = { today: [] as T[], upcoming: [] as T[], past: [] as T[] };
  const sorted = [...items].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  for (const a of sorted) {
    const t = Date.parse(a.scheduledAt);
    if (t < start) out.past.push(a);
    else if (t < end) out.today.push(a);
    else out.upcoming.push(a);
  }
  out.past.reverse();
  return out;
}

/** "GG.AA.YYYY" + "SS:DD" (cihaz saati) → UTC ISO; geçersizse `null`. */
export function localDateTimeToIso(dateTr: string, time: string): string | null {
  const dm = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(dateTr.trim());
  const tm = /^(\d{1,2})[:.](\d{2})$/.exec(time.trim());
  if (!dm || !tm) return null;
  const [d, m, y] = [Number(dm[1]), Number(dm[2]), Number(dm[3])];
  const [hh, mm] = [Number(tm[1]), Number(tm[2])];
  if (hh > 23 || mm > 59) return null;
  const date = new Date(y, m - 1, d, hh, mm);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date.toISOString();
}

/** Cihaz takvimine göre "GG.AA.YYYY". */
export function trDateOf(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(date.getDate())}.${p(date.getMonth() + 1)}.${date.getFullYear()}`;
}

/** "80,5" / "80.5" → 80.5; boş → `undefined`; geçersiz → `NaN`. */
export function parseDecimalTr(text: string): number | undefined {
  const t = text.trim().replace(",", ".");
  if (!t) return undefined;
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : Number.NaN;
}

/** "Bekleyen Öğün & Tahlil" KPI'ı: toplam değer, "3 öğün · 1 tahlil" alt satırı ve erişilebilirlik metni. */
export function pendingReviewSummary(
  meals: { count: number; capped: boolean } | null,
  labs: { count: number; capped: boolean } | null,
): { value: string; hint: string; a11y: string } {
  if (!meals && !labs) return { value: "—", hint: "Öğün ve tahlil onayları", a11y: "yükleniyor" };
  const fmt = (x: { count: number; capped: boolean } | null) =>
    x ? `${x.count}${x.capped ? "+" : ""}` : "—";
  const total = (meals?.count ?? 0) + (labs?.count ?? 0);
  const value = `${total}${meals?.capped || labs?.capped || !meals || !labs ? "+" : ""}`;
  const hint = `${fmt(meals)} öğün · ${fmt(labs)} tahlil`;
  return { value, hint, a11y: `${fmt(meals)} bekleyen öğün, ${fmt(labs)} bekleyen tahlil` };
}
