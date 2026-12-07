import type { PhotoAngle, ProgressPhotoSession } from "@nutfeat/shared";

export const ANGLES: readonly PhotoAngle[] = ["FRONT", "SIDE", "BACK"];

export const ANGLE_LABELS_TR: Record<PhotoAngle, string> = {
  FRONT: "Önden",
  SIDE: "Yandan",
  BACK: "Arkadan",
};

/** Diyetisyen "KVKK & Danışan Mahremiyeti Taahhütnamesi" maddeleri. */
export const PLEDGE_POINTS = [
  "Danışan fotoğraflarını yalnızca klinik takip ve beslenme danışmanlığı amacıyla görüntüleyeceğim.",
  "Fotoğrafların ekran görüntüsünü almayacağım, cihazıma kaydetmeyeceğim, kopyalamayacağım.",
  "Danışanın yazılı izni olmadan hiçbir mecrada, sosyal medyada veya sunumda paylaşmayacağım.",
  "Aksi davranışın KVKK ve TCK m.135–136 kapsamında hukuki ve cezai sorumluluk doğurabileceğini biliyorum.",
] as const;

/** "7 Aralık 2026" */
export function photoDateLabel(iso: string): string {
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(`${iso}T12:00:00`),
  );
}

/** Görsel üstü dinamik filigran: danışan adı · fotoğraf tarihi · görüntüleyen diyetisyen. */
export function watermarkText(input: { clientName: string; date: string; dietitianName: string }): string {
  const parts = [
    input.clientName.trim(),
    photoDateLabel(input.date),
    input.dietitianName.trim() || "Diyetisyen",
  ];
  return `${parts.filter(Boolean).join(" · ")} · NutFeat Gizli`;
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
