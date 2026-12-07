import type { PhotoAngle, ProgressPhotoSession } from "@nutfeat/shared";

export const ANGLE_LABELS_TR: Record<PhotoAngle, string> = {
  FRONT: "Önden",
  SIDE: "Yandan",
  BACK: "Arkadan",
};

export const ANGLES: readonly PhotoAngle[] = ["FRONT", "SIDE", "BACK"];

/** Gelişim fotoğrafı açık rıza metni sürümü (API'deki CONSENT_POLICY_VERSION ile aynı olmalı). */
export const PHOTO_CONSENT_POINTS = [
  "Fotoğraflarınız yalnızca atanmış diyetisyeniniz tarafından klinik takip amacıyla görüntülenir.",
  "Yazılı izniniz olmadan hiçbir mecrada veya sosyal medyada paylaşılamaz.",
  "AWS (Stockholm) üzerindeki şifreli (AES-256) sunucularda saklanır; herkese açık bağlantı üretilmez.",
  "Tüm fotoğraflarınızı tek dokunuşla kalıcı olarak silebilir, açık rızanızı istediğiniz an geri çekebilirsiniz.",
] as const;

const DAY_MS = 24 * 60 * 60 * 1000;
const toUtc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

/** "7 Aralık 2026" */
export function longDateLabel(iso: string): string {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(toUtc(iso)));
}

/**
 * Kayıt grubunun alt başlığı: danışanın verdiği etiket, yoksa ilk kayda göre "Başlangıç" / "Hafta N".
 * `sessions` en yeni tarih önce sıralıdır (API sırası).
 */
export function sessionCaption(
  session: Pick<ProgressPhotoSession, "date" | "label">,
  sessions: readonly Pick<ProgressPhotoSession, "date">[],
): string {
  if (session.label) return session.label;
  const first = sessions.reduce<string | null>(
    (min, s) => (min === null || s.date < min ? s.date : min),
    null,
  );
  if (!first || first === session.date) return "Başlangıç";
  const weeks = Math.floor((toUtc(session.date) - toUtc(first)) / DAY_MS / 7);
  return weeks < 1 ? `${Math.round((toUtc(session.date) - toUtc(first)) / DAY_MS)}. gün` : `Hafta ${weeks}`;
}

/** Karşılaştırma için varsayılan seçim: en eski (Önce) ↔ en yeni (Sonra). */
export function defaultComparison(sessions: readonly Pick<ProgressPhotoSession, "date">[]): {
  before: string | null;
  after: string | null;
} {
  if (sessions.length < 2) return { before: null, after: null };
  const dates = sessions.map((s) => s.date).sort();
  return { before: dates[0]!, after: dates[dates.length - 1]! };
}

/** Bu tarih için boş açı slotları (yeni kayıt ekranındaki rehber). */
export function missingAngles(session: Pick<ProgressPhotoSession, "photos"> | undefined): PhotoAngle[] {
  return ANGLES.filter((a) => !session?.photos[a]);
}
