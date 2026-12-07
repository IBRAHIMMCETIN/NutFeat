import {
  PHOTO_ANGLES,
  ProgressPhotoSchema,
  SK_PREFIX,
  hasActiveConsent,
  isoDateInTimeZone,
  keys,
  progressPhotoEligibility,
  type ProgressPhoto,
  type ProgressPhotoSession,
  type ProgressPhotoView,
} from "@nutfeat/shared";
import type { ClientScope } from "../../shared/auth/guards.js";
import type { Item, Page, TransactItemInput } from "../../shared/db/dynamo.js";
import { AppError } from "../../shared/errors.js";
import { nowOf, type AppDeps } from "../../shared/http/types.js";
import { mediaKeys } from "../../shared/s3/media.js";
import { consentStateOf } from "../consents/consent.service.js";

export function toPhotoItem(photo: ProgressPhoto): Item {
  return {
    PK: keys.clientRoot(photo.clientId),
    SK: keys.photoSk(photo.date, photo.angle),
    entity: "PROGRESS_PHOTO",
    ...photo,
  };
}

export function parsePhoto(item: Item): ProgressPhoto | null {
  const parsed = ProgressPhotoSchema.safeParse(item);
  return parsed.success ? parsed.data : null;
}

/** Danışanın gelişim fotoğrafı yükleyebilmesi için: açık rıza + 18 yaş kontrolü (aksi 403). */
export function assertCanUploadProgressPhotos(deps: AppDeps, profile: Item): void {
  if (!hasActiveConsent(consentStateOf(profile), "PROGRESS_PHOTOS_EXPLICIT")) {
    throw new AppError(
      403,
      "PHOTO_CONSENT_REQUIRED",
      "Gelişim fotoğrafı yüklemek için önce ayrı açık rıza onayı vermelisiniz",
    );
  }
  const today = isoDateInTimeZone(nowOf(deps));
  const birthDate = typeof profile.birthDate === "string" ? profile.birthDate : null;
  const eligibility = progressPhotoEligibility(birthDate, today);
  if (!eligibility.allowed) {
    throw eligibility.reason === "UNDER_AGE"
      ? new AppError(403, "UNDER_AGE", "18 yaşından küçük danışanlar için gelişim fotoğrafı modülü kapalıdır")
      : new AppError(
          403,
          "BIRTH_DATE_REQUIRED",
          "Gelişim fotoğrafı yüklemeden önce profilinize doğum tarihinizi ekleyin",
        );
  }
}

/** Danışanın tüm gelişim fotoğrafı kayıtları (sayfalı sorgu, en fazla 10 sayfa × 100). */
export async function listPhotos(deps: AppDeps, scope: ClientScope): Promise<ProgressPhoto[]> {
  const out: ProgressPhoto[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < 10; page++) {
    const res: Page<Item> = await deps.db.query<Item>({
      partition: keys.clientRoot(scope.clientId),
      sortKey: { beginsWith: SK_PREFIX.photo },
      limit: 100,
      cursor,
      scanForward: false,
    });
    for (const item of res.items) {
      const p = parsePhoto(item);
      if (p && p.tenantId === scope.tenantId) out.push(p);
    }
    cursor = res.nextCursor;
    if (!cursor) break;
  }
  return out;
}

/** Tarih bazlı gruplar (en yeni tarih önce); her grupta Önden/Yandan/Arkadan slotları. */
export function groupSessions(photos: readonly ProgressPhotoView[]): ProgressPhotoSession[] {
  const byDate = new Map<string, ProgressPhotoSession>();
  for (const p of photos) {
    const s = byDate.get(p.date) ?? { date: p.date, photos: {} };
    s.photos[p.angle] = p;
    if (p.label && !s.label) s.label = p.label;
    byDate.set(p.date, s);
  }
  return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date));
}

/** 10 dk geçerli görüntüleme URL'leri ekler (public URL üretilmez). */
export async function withViewUrls(deps: AppDeps, photos: readonly ProgressPhoto[]) {
  return Promise.all(
    photos.map(async (p): Promise<ProgressPhotoView> => {
      const { url, expiresIn } = await deps.media.presignDownload({
        key: p.imageKey,
        kind: "PROGRESS_PHOTO",
      });
      return { ...p, url, urlExpiresIn: expiresIn };
    }),
  );
}

/**
 * Unutulma hakkı: danışanın tüm gelişim fotoğraflarını S3 öneki (kayda bağlanmamış yetim dosyalar dahil)
 * ve DynamoDB'den kalıcı olarak siler. Silinen kayıt ve dosya sayısını döner.
 */
export async function deleteAllPhotos(
  deps: AppDeps,
  scope: ClientScope,
): Promise<{ deletedRecords: number; deletedObjects: number }> {
  const photos = await listPhotos(deps, scope);
  const deletedObjects = await deps.media.deletePrefix(
    mediaKeys.progressPhotoPrefix(scope.tenantId, scope.clientId),
  );
  // Önek dışında kalmış (eski düzen) anahtarlar da tek tek silinir.
  const prefix = mediaKeys.progressPhotoPrefix(scope.tenantId, scope.clientId);
  await Promise.all(
    photos.filter((p) => !p.imageKey.startsWith(prefix)).map((p) => deps.media.deleteObject(p.imageKey)),
  );
  const deletes: TransactItemInput[] = photos.map((p) => ({
    Delete: { Key: { PK: keys.clientRoot(scope.clientId), SK: keys.photoSk(p.date, p.angle) } },
  }));
  for (let i = 0; i < deletes.length; i += 100) await deps.db.transactWrite(deletes.slice(i, i + 100));
  return { deletedRecords: photos.length, deletedObjects };
}

export const ANGLE_ORDER = PHOTO_ANGLES;
