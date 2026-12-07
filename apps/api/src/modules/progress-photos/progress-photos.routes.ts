import {
  CONSENT_POLICY_VERSION,
  CreateProgressPhotoInputSchema,
  IsoDateSchema,
  PhotoAngleSchema,
  ProgressPhotoUploadInputSchema,
  hasActiveConsent,
  isoDateInTimeZone,
  keys,
  type ProgressPhoto,
} from "@nutfeat/shared";
import { resolveClientScope } from "../../shared/auth/guards.js";
import { createClientDirectory } from "../../shared/db/client-directory.js";
import { AppError, badRequest, notFound } from "../../shared/errors.js";
import { parseWith, readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, newIdOf, nowOf } from "../../shared/http/types.js";
import { extensionForMime, mediaKeys } from "../../shared/s3/media.js";
import { consentStateOf, requireHealthDataConsent } from "../consents/consent.service.js";
import {
  assertCanUploadProgressPhotos,
  deleteAllPhotos,
  groupSessions,
  listPhotos,
  parsePhoto,
  toPhotoItem,
  withViewUrls,
} from "./progress-photos.service.js";

const BASE = "/api/clients/:clientId/progress-photos";

/**
 * Vücut gelişim fotoğrafları (Önden / Yandan / Arkadan) — KVKK özel nitelikli veri.
 * - Yükleme/silme yalnızca danışanın kendisi (JWT clientId); görüntüleme danışan veya atanmış diyetisyen.
 * - Yükleme: sağlık verisi açık rızası + ayrı fotoğraf açık rızası + 18 yaş kontrolü; 5 dk presigned PUT (SSE-S3).
 * - Görüntüleme: 10 dk presigned GET; diyetisyen önce gizlilik taahhüdünü onaylamalıdır.
 */
export const progressPhotosRoutes: Route[] = [
  protectedRoute("POST", `${BASE}/upload-url`, ["CLIENT"], async ({ req, params, auth, deps }) => {
    const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
    const input = readJsonBody(req, ProgressPhotoUploadInputSchema);
    const profile = await requireHealthDataConsent(deps, scope);
    assertCanUploadProgressPhotos(deps, profile);
    if (input.date > isoDateInTimeZone(nowOf(deps))) throw badRequest("Gelecek tarihli fotoğraf yüklenemez");

    const photoId = newIdOf(deps);
    const key = mediaKeys.progressPhoto(
      scope.tenantId,
      scope.clientId,
      input.date,
      input.angle,
      photoId,
      extensionForMime(input.mimeType),
    );
    const upload = await deps.media.presignUpload({
      key,
      kind: "PROGRESS_PHOTO",
      contentType: input.mimeType,
      contentLength: input.sizeBytes,
    });
    return json(200, {
      photoId,
      key,
      uploadUrl: upload.url,
      headers: upload.headers,
      expiresIn: upload.expiresIn,
    });
  }),

  /** Yüklenen dosyayı tarih + açı slotuna bağlar; slotta eski fotoğraf varsa S3'ten de silinir. */
  protectedRoute("POST", BASE, ["CLIENT"], async ({ req, params, auth, deps, log }) => {
    const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
    const input = readJsonBody(req, CreateProgressPhotoInputSchema);
    const profile = await requireHealthDataConsent(deps, scope);
    assertCanUploadProgressPhotos(deps, profile);
    const expectedKey = mediaKeys.progressPhoto(
      scope.tenantId,
      scope.clientId,
      input.date,
      input.angle,
      input.photoId,
      extensionForMime(input.mimeType),
    );
    // Anahtar birebir bu danışanın/slotun önekinde olmalı: başka danışanın dosyası bağlanamaz.
    if (input.imageKey !== expectedKey) throw new AppError(403, "FORBIDDEN", "Dosya bu danışana ait değil");

    const slotKey = { PK: keys.clientRoot(scope.clientId), SK: keys.photoSk(input.date, input.angle) };
    const existingItem = await deps.db.get(slotKey);
    const existing = existingItem ? parsePhoto(existingItem) : null;

    const photo: ProgressPhoto = {
      photoId: input.photoId,
      clientId: scope.clientId,
      tenantId: scope.tenantId,
      date: input.date,
      angle: input.angle,
      imageKey: expectedKey,
      mimeType: input.mimeType,
      ...(input.label ? { label: input.label } : existing?.label ? { label: existing.label } : {}),
      createdAt: nowOf(deps).toISOString(),
    };
    await deps.db.put(toPhotoItem(photo));
    if (existing && existing.imageKey !== photo.imageKey) {
      await deps.media.deleteObject(existing.imageKey).catch(() => log.warn("progress_photo_cleanup_failed"));
    }
    log.info("progress_photo_saved", { clientId: scope.clientId, angle: photo.angle, replaced: !!existing });
    const [view] = await withViewUrls(deps, [photo]);
    return json(201, view);
  }),

  /** Tarih bazlı gruplanmış fotoğraflar + 10 dk geçerli görüntüleme URL'leri. */
  protectedRoute("GET", BASE, ["CLIENT", "DIETITIAN"], async ({ params, auth, deps, log }) => {
    const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
    if (auth.role === "DIETITIAN") {
      const tenant = await deps.db.get(keys.tenantProfile(scope.tenantId));
      if (
        !hasActiveConsent(consentStateOf(tenant), "DIETITIAN_PHOTO_CONFIDENTIALITY", CONSENT_POLICY_VERSION)
      ) {
        throw new AppError(
          403,
          "PHOTO_PLEDGE_REQUIRED",
          "Danışan fotoğraflarını görüntülemek için KVKK & Danışan Mahremiyeti Taahhütnamesi'ni onaylayın",
        );
      }
    }
    const profile = await deps.db.get(keys.clientProfile(scope.tenantId, scope.clientId));
    const consentActive = hasActiveConsent(consentStateOf(profile), "PROGRESS_PHOTOS_EXPLICIT");
    // Rıza geri çekildiyse (silme yarım kalmış olsa bile) diyetisyen hiçbir fotoğraf göremez.
    const photos = consentActive || auth.role === "CLIENT" ? await listPhotos(deps, scope) : [];
    const views = await withViewUrls(deps, photos);
    log.info("progress_photos_viewed", {
      clientId: scope.clientId,
      viewerRole: auth.role,
      count: views.length,
    });
    return json(200, { consentActive, sessions: groupSessions(views) });
  }),

  /** Tekli kalıcı silme: DynamoDB kaydı + S3 nesnesi. */
  protectedRoute("DELETE", `${BASE}/:date/:angle`, ["CLIENT"], async ({ params, auth, deps, log }) => {
    const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
    const date = parseWith(IsoDateSchema, params.date);
    const angle = parseWith(PhotoAngleSchema, params.angle);
    const slotKey = { PK: keys.clientRoot(scope.clientId), SK: keys.photoSk(date, angle) };
    const item = await deps.db.get(slotKey);
    const photo = item ? parsePhoto(item) : null;
    if (!photo || photo.tenantId !== scope.tenantId) throw notFound("Fotoğraf bulunamadı");
    await deps.media.deleteObject(photo.imageKey);
    await deps.db.delete(slotKey);
    log.info("progress_photo_deleted", { clientId: scope.clientId, angle });
    return json(200, { deleted: true });
  }),

  /** Toplu kalıcı silme (unutulma hakkı): tüm fotoğraflar S3 ve veritabanından silinir. */
  protectedRoute("DELETE", BASE, ["CLIENT"], async ({ params, auth, deps, log }) => {
    const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
    const result = await deleteAllPhotos(deps, scope);
    log.info("progress_photos_purged", { clientId: scope.clientId, ...result });
    return json(200, result);
  }),
];
