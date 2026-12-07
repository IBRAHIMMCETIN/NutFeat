import {
  DIETITIAN_PHOTO_PLEDGE_POINTS,
  photoDateLabelTr,
  progressPhotoWatermark,
  type PhotoAngle,
  type ProgressPhotoSession,
} from "@nutfeat/shared";

export const ANGLES: readonly PhotoAngle[] = ["FRONT", "SIDE", "BACK"];

export const ANGLE_LABELS_TR: Record<PhotoAngle, string> = {
  FRONT: "Önden",
  SIDE: "Yandan",
  BACK: "Arkadan",
};

/** Diyetisyen taahhütnamesi ve filigran kuralları mobil Klinik Modu ile ortaktır (packages/shared). */
export const PLEDGE_POINTS = DIETITIAN_PHOTO_PLEDGE_POINTS;
export const photoDateLabel = photoDateLabelTr;
export const watermarkText = progressPhotoWatermark;

/** Karşılaştırma için varsayılan seçim: en eski (Önce) ↔ en yeni (Sonra). */
export function defaultComparison(sessions: readonly Pick<ProgressPhotoSession, "date">[]): {
  before: string | null;
  after: string | null;
} {
  if (sessions.length < 2) return { before: null, after: null };
  const dates = sessions.map((s) => s.date).sort();
  return { before: dates[0]!, after: dates[dates.length - 1]! };
}
