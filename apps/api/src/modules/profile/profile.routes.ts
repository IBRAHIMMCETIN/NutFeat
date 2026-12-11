import {
  AvatarUploadInputSchema,
  ClinicLogoUploadInputSchema,
  RegisterPushTokenInputSchema,
  SK_PREFIX,
  SetAvatarInputSchema,
  SetClinicLogoInputSchema,
  UpdateDietitianProfileInputSchema,
  UpdateNotificationPrefsInputSchema,
  keys,
  type AuthContext,
} from "@nutfeat/shared";
import { forbidden } from "../../shared/errors.js";
import { readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, newIdOf, nowOf } from "../../shared/http/types.js";
import { assertAvatarKeyOwned, extensionForMime, mediaKeys } from "../../shared/s3/media.js";
import { ClientsRepository } from "../clients/clients.repository.js";
import { parseNotification } from "../notifications/notifications.service.js";
import type { AppDeps } from "../../shared/http/types.js";
import type { Logger } from "../../shared/logger.js";
import { avatarUrlOf, clinicLogoUrlOf } from "./avatar.js";

/** Oturumdaki kullanıcının profil kaydı ve fotoğraf klasörü (yalnızca JWT'den türetilir). */
function avatarTarget(auth: AuthContext) {
  if (auth.role === "CLIENT") {
    return {
      key: keys.clientProfile(auth.tenantId, auth.clientId),
      prefix: `${mediaKeys.clientPrefix(auth.tenantId, auth.clientId)}avatar/`,
      newKey: (id: string, ext: string) => mediaKeys.clientAvatar(auth.tenantId, auth.clientId, id, ext),
    };
  }
  if (auth.role === "DIETITIAN") {
    return {
      key: keys.tenantProfile(auth.tenantId),
      prefix: `tenants/${auth.tenantId}/profile/avatar/`,
      newKey: (id: string, ext: string) => mediaKeys.dietitianAvatar(auth.tenantId, id, ext),
    };
  }
  throw forbidden();
}

const NOTIFICATION_PAGE = 30;

/** Klinik logosunu kiracı profiline bağlar (`null` kaldırır); eski dosya S3'ten silinir. */
async function setClinicLogo(deps: AppDeps, log: Logger, tenantId: string, key: string | null) {
  const prefix = mediaKeys.clinicLogoPrefix(tenantId);
  if (key !== null) assertAvatarKeyOwned(key, prefix);
  const previous = await deps.db.update({
    Key: keys.tenantProfile(tenantId),
    UpdateExpression: "SET clinicLogoKey = :k, updatedAt = :now",
    ConditionExpression: "attribute_exists(PK)",
    ExpressionAttributeValues: { ":k": key, ":now": nowOf(deps).toISOString() },
    ReturnValues: "UPDATED_OLD",
  });
  const oldKey = previous?.clinicLogoKey;
  if (typeof oldKey === "string" && oldKey !== key && oldKey.startsWith(prefix)) {
    await deps.media.deleteObject(oldKey).catch(() => log.warn("clinic_logo_cleanup_failed"));
  }
  log.info("clinic_logo_updated", { removed: key === null });
  return { clinicLogoUrl: await clinicLogoUrlOf(deps, key) };
}

export const profileRoutes: Route[] = [
  /** `POST /api/me/avatar/upload-url` — profil fotoğrafı için 60 sn geçerli presigned PUT (yalnızca görsel, 5 MB). */
  protectedRoute(
    "POST",
    "/api/me/avatar/upload-url",
    ["DIETITIAN", "CLIENT"],
    async ({ req, auth, deps }) => {
      const target = avatarTarget(auth);
      const input = readJsonBody(req, AvatarUploadInputSchema);
      const key = target.newKey(newIdOf(deps), extensionForMime(input.mimeType));
      const upload = await deps.media.presignUpload({
        key,
        kind: "AVATAR",
        contentType: input.mimeType,
        contentLength: input.sizeBytes,
      });
      return json(200, { key, uploadUrl: upload.url, headers: upload.headers, expiresIn: upload.expiresIn });
    },
  ),

  /** `PUT /api/me/avatar` — yüklenen fotoğrafı profile bağlar (`key: null` kaldırır); eskisi S3'ten silinir. */
  protectedRoute("PUT", "/api/me/avatar", ["DIETITIAN", "CLIENT"], async ({ req, auth, deps, log }) => {
    const target = avatarTarget(auth);
    const { key } = readJsonBody(req, SetAvatarInputSchema);
    if (key !== null) assertAvatarKeyOwned(key, target.prefix);
    const previous = await deps.db.update({
      Key: target.key,
      UpdateExpression: "SET avatarKey = :k, updatedAt = :now",
      ConditionExpression: "attribute_exists(PK)",
      ExpressionAttributeValues: { ":k": key, ":now": nowOf(deps).toISOString() },
      ReturnValues: "UPDATED_OLD",
    });
    const oldKey = previous?.avatarKey;
    if (typeof oldKey === "string" && oldKey !== key && oldKey.startsWith(target.prefix)) {
      await deps.media.deleteObject(oldKey).catch(() => log.warn("avatar_cleanup_failed"));
    }
    log.info("avatar_updated", { role: auth.role, removed: key === null });
    return json(200, { avatarUrl: await avatarUrlOf(deps, key) });
  }),

  /**
   * `POST /api/me/clinic-logo/upload-url` — klinik/marka logosu için 60 sn geçerli presigned PUT
   * (PNG/JPG/WebP/SVG, en fazla 2 MB; Content-Type ve Content-Length imzaya dahil).
   */
  protectedRoute("POST", "/api/me/clinic-logo/upload-url", ["DIETITIAN"], async ({ req, auth, deps }) => {
    if (auth.role !== "DIETITIAN") throw forbidden();
    const input = readJsonBody(req, ClinicLogoUploadInputSchema);
    const key = mediaKeys.clinicLogo(auth.tenantId, newIdOf(deps), extensionForMime(input.mimeType));
    const upload = await deps.media.presignUpload({
      key,
      kind: "CLINIC_LOGO",
      contentType: input.mimeType,
      contentLength: input.sizeBytes,
    });
    return json(200, { key, uploadUrl: upload.url, headers: upload.headers, expiresIn: upload.expiresIn });
  }),

  /** `PUT /api/me/clinic-logo` — yüklenen logoyu profile bağlar/değiştirir (`key: null` kaldırır). */
  protectedRoute("PUT", "/api/me/clinic-logo", ["DIETITIAN"], async ({ req, auth, deps, log }) => {
    if (auth.role !== "DIETITIAN") throw forbidden();
    const { key } = readJsonBody(req, SetClinicLogoInputSchema);
    return json(200, await setClinicLogo(deps, log, auth.tenantId, key));
  }),

  /** `DELETE /api/me/clinic-logo` — logoyu kaldırır; PDF'lerde yalnızca ad/unvan gösterilir. */
  protectedRoute("DELETE", "/api/me/clinic-logo", ["DIETITIAN"], async ({ auth, deps, log }) => {
    if (auth.role !== "DIETITIAN") throw forbidden();
    return json(200, await setClinicLogo(deps, log, auth.tenantId, null));
  }),

  /** `PATCH /api/me/profile` — diyetisyenin görünen adı, unvanı (danışan ekranında görünür) ve klinik adı. */
  protectedRoute("PATCH", "/api/me/profile", ["DIETITIAN"], async ({ req, auth, deps }) => {
    if (auth.role !== "DIETITIAN") throw forbidden();
    const input = readJsonBody(req, UpdateDietitianProfileInputSchema);
    const names: Record<string, string> = {};
    const values: Record<string, unknown> = { ":now": nowOf(deps).toISOString() };
    const sets = ["updatedAt = :now"];
    Object.entries(input).forEach(([k, v], i) => {
      names[`#f${i}`] = k;
      values[`:f${i}`] = v;
      sets.push(`#f${i} = :f${i}`);
    });
    const attrs = await deps.db.update({
      Key: keys.tenantProfile(auth.tenantId),
      UpdateExpression: `SET ${sets.join(", ")}`,
      ConditionExpression: "attribute_exists(PK)",
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ReturnValues: "ALL_NEW",
    });
    return json(200, {
      name: attrs?.name ?? null,
      title: attrs?.title ?? null,
      clinicName: attrs?.clinicName ?? null,
      avatarUrl: await avatarUrlOf(deps, attrs?.avatarKey),
      clinicLogoUrl: await clinicLogoUrlOf(deps, attrs?.clinicLogoKey),
    });
  }),

  /** `GET /api/me/notifications` — danışanın bildirim merkezi (son 30, en yeni önce) + okunmamış sayısı. */
  protectedRoute("GET", "/api/me/notifications", ["CLIENT"], async ({ auth, deps }) => {
    if (auth.role !== "CLIENT") throw forbidden();
    const page = await deps.db.query({
      partition: keys.clientRoot(auth.clientId),
      sortKey: { beginsWith: SK_PREFIX.notification },
      limit: NOTIFICATION_PAGE,
      scanForward: false,
    });
    const items = page.items.map(parseNotification).filter((n) => n !== null);
    return json(200, { items, unreadCount: items.filter((n) => !n.readAt).length });
  }),

  /** `POST /api/me/notifications/read` — görünen tüm bildirimleri okundu işaretler. */
  protectedRoute("POST", "/api/me/notifications/read", ["CLIENT"], async ({ auth, deps }) => {
    if (auth.role !== "CLIENT") throw forbidden();
    const now = nowOf(deps).toISOString();
    const page = await deps.db.query({
      partition: keys.clientRoot(auth.clientId),
      sortKey: { beginsWith: SK_PREFIX.notification },
      limit: NOTIFICATION_PAGE,
      scanForward: false,
    });
    const unread = page.items.filter((i) => !i.readAt);
    await Promise.all(
      unread.map((i) =>
        deps.db.update({
          Key: { PK: String(i.PK), SK: String(i.SK) },
          UpdateExpression: "SET readAt = :now",
          ExpressionAttributeValues: { ":now": now },
        }),
      ),
    );
    return json(200, { updated: unread.length });
  }),

  /**
   * `POST /api/me/notifications/seen` — diyetisyen bildirim zilini açtı: okunmamış sayaç sıfırlanır.
   * Diyetisyen bildirimleri bekleyen inceleme/tahlil kuyruğundan türetilir; `notificationsSeenAt` sonrası
   * oluşturulan kayıtlar okunmamış sayılır. Kayıt daima JWT'deki tenantId ile güncellenir.
   */
  protectedRoute("POST", "/api/me/notifications/seen", ["DIETITIAN"], async ({ auth, deps }) => {
    if (auth.role !== "DIETITIAN") throw forbidden();
    const now = nowOf(deps).toISOString();
    await deps.db.update({
      Key: keys.tenantProfile(auth.tenantId),
      UpdateExpression: "SET notificationsSeenAt = :now",
      ConditionExpression: "attribute_exists(PK)",
      ExpressionAttributeValues: { ":now": now },
    });
    return json(200, { seenAt: now });
  }),

  /** `POST /api/me/push-token` — Expo push token kaydı (cihaz başına; aynı cihaz güncellenir). */
  protectedRoute("POST", "/api/me/push-token", ["CLIENT"], async ({ req, auth, deps, log }) => {
    if (auth.role !== "CLIENT") throw forbidden();
    const input = readJsonBody(req, RegisterPushTokenInputSchema);
    await deps.db.put({
      PK: keys.clientRoot(auth.clientId),
      SK: keys.pushTokenSk(input.deviceId),
      entity: "PUSH_TOKEN",
      tenantId: auth.tenantId,
      clientId: auth.clientId,
      ...input,
      updatedAt: nowOf(deps).toISOString(),
    });
    log.info("push_token_registered", { platform: input.platform });
    return json(200, { ok: true });
  }),

  /** `PATCH /api/me/notification-prefs` — öğün/su/takviye hatırlatıcıları ve diyetisyen geri bildirimleri. */
  protectedRoute("PATCH", "/api/me/notification-prefs", ["CLIENT"], async ({ req, auth, deps }) => {
    if (auth.role !== "CLIENT") throw forbidden();
    const input = readJsonBody(req, UpdateNotificationPrefsInputSchema);
    const repo = new ClientsRepository(deps.db);
    const profile = await repo.get(auth.tenantId, auth.clientId);
    if (!profile) throw forbidden();
    const prefs = { ...profile.notificationPrefs, ...input };
    await deps.db.update({
      Key: keys.clientProfile(auth.tenantId, auth.clientId),
      UpdateExpression: "SET notificationPrefs = :p, updatedAt = :now",
      ConditionExpression: "attribute_exists(PK)",
      ExpressionAttributeValues: { ":p": prefs, ":now": nowOf(deps).toISOString() },
    });
    return json(200, prefs);
  }),
];
