import {
  CreateLabResultInputSchema,
  LabResultSchema,
  LabUploadInputSchema,
  ReviewLabResultInputSchema,
  ReviewStatusSchema,
  SK_PREFIX,
  keys,
  type LabResult,
} from "@nutfeat/shared";
import { z } from "zod";
import { requireTenantScope, resolveClientScope, type ClientScope } from "../../shared/auth/guards.js";
import { createClientDirectory } from "../../shared/db/client-directory.js";
import type { Item } from "../../shared/db/dynamo.js";
import { AppError, notFound, toAppError } from "../../shared/errors.js";
import { parseWith, readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, newIdOf, nowOf, type AppDeps } from "../../shared/http/types.js";
import { assertKeyBelongsToClient, extensionForMime, mediaKeys } from "../../shared/s3/media.js";
import { requireHealthDataConsent } from "../consents/consent.service.js";
import { notifyClient } from "../notifications/notifications.service.js";
import { avatarUrlOf } from "../profile/avatar.js";

function toLabItem(lab: LabResult): Item {
  return {
    PK: keys.clientRoot(lab.clientId),
    SK: keys.labSk(lab.testDate, lab.labId),
    GSI1PK: keys.gsi1.labReview(lab.tenantId, lab.status),
    GSI1SK: keys.gsi1.labReviewSk(lab.createdAt, lab.clientId, lab.labId),
    entity: "LAB_RESULT",
    ...lab,
  };
}

function parseLab(item: Item): LabResult | null {
  const parsed = LabResultSchema.safeParse(item);
  return parsed.success ? parsed.data : null;
}

/** Tahlil dosyası en fazla 5 dk geçerli presigned GET ile açılır (public URL yok). */
async function withFileUrl(deps: AppDeps, lab: LabResult) {
  const { url } = await deps.media.presignDownload({ key: lab.fileKey, kind: "LAB_RESULT" });
  return { ...lab, fileUrl: url };
}

const QueueQuerySchema = z.object({
  status: ReviewStatusSchema.default("PENDING_REVIEW"),
  limit: z.coerce.number().int().min(1).max(50).default(30),
  cursor: z.string().max(1024).optional(),
});

const STATUS_TEXT = {
  PENDING_REVIEW: "inceleme bekliyor",
  REVIEWED: "değerlendirildi",
  NEEDS_REVISION: "tekrar tahlil gerekiyor",
} as const;

export const labResultsRoutes: Route[] = [
  /** `POST /api/clients/:clientId/lab-results/upload-url` — PDF/görsel için 60 sn geçerli presigned PUT. */
  protectedRoute(
    "POST",
    "/api/clients/:clientId/lab-results/upload-url",
    ["CLIENT"],
    async ({ req, params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const input = readJsonBody(req, LabUploadInputSchema);
      await requireHealthDataConsent(deps, scope);
      const labId = newIdOf(deps);
      const key = mediaKeys.labDocument(
        scope.tenantId,
        scope.clientId,
        input.testDate.slice(0, 7),
        labId,
        extensionForMime(input.mimeType),
      );
      const upload = await deps.media.presignUpload({
        key,
        kind: "LAB_RESULT",
        contentType: input.mimeType,
        contentLength: input.sizeBytes,
      });
      return json(200, {
        labId,
        key,
        uploadUrl: upload.url,
        headers: upload.headers,
        expiresIn: upload.expiresIn,
      });
    },
  ),

  /** `POST /api/clients/:clientId/lab-results` — yüklenen dosyayı tarih/başlık/notla kaydeder. */
  protectedRoute(
    "POST",
    "/api/clients/:clientId/lab-results",
    ["CLIENT"],
    async ({ req, params, auth, deps, log }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const input = readJsonBody(req, CreateLabResultInputSchema);
      await requireHealthDataConsent(deps, scope);
      assertKeyBelongsToClient(input.fileKey, scope.tenantId, scope.clientId);
      if (!input.fileKey.includes(`/lab-results/`) || !input.fileKey.includes(`/${input.labId}/`)) {
        throw new AppError(400, "BAD_REQUEST", "Dosya anahtarı bu tahlile ait değil");
      }
      const now = nowOf(deps).toISOString();
      const lab: LabResult = {
        labId: input.labId,
        clientId: scope.clientId,
        tenantId: scope.tenantId,
        title: input.title,
        testDate: input.testDate,
        fileKey: input.fileKey,
        mimeType: input.mimeType,
        ...(input.clientNote ? { clientNote: input.clientNote } : {}),
        status: "PENDING_REVIEW",
        dietitianComment: null,
        reviewedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      try {
        await deps.db.put(toLabItem(lab), { ConditionExpression: "attribute_not_exists(PK)" });
      } catch (err) {
        if (toAppError(err).status === 409)
          throw new AppError(409, "LAB_EXISTS", "Bu tahlil zaten kaydedildi");
        throw err;
      }
      log.info("lab_result_created", { clientId: scope.clientId, labId: lab.labId, mimeType: lab.mimeType });
      return json(201, await withFileUrl(deps, lab));
    },
  ),

  /** `GET /api/clients/:clientId/lab-results` — danışanın tahlilleri (en yeni önce) + 5 dk'lık dosya URL'leri. */
  protectedRoute(
    "GET",
    "/api/clients/:clientId/lab-results",
    ["DIETITIAN", "CLIENT"],
    async ({ params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const page = await deps.db.query({
        partition: keys.clientRoot(scope.clientId),
        sortKey: { beginsWith: SK_PREFIX.lab },
        limit: 100,
        scanForward: false,
      });
      const labs = page.items
        .map(parseLab)
        .filter((l): l is LabResult => !!l && l.tenantId === scope.tenantId)
        .sort((a, b) => b.testDate.localeCompare(a.testDate) || b.createdAt.localeCompare(a.createdAt));
      return json(200, { items: await Promise.all(labs.map((l) => withFileUrl(deps, l))) });
    },
  ),

  /** `GET /api/lab-results?status=PENDING_REVIEW` — kiracı genelinde tahlil kuyruğu (GSI1, en yeni önce). */
  protectedRoute("GET", "/api/lab-results", ["DIETITIAN"], async ({ req, auth, deps }) => {
    const tenantId = requireTenantScope(auth);
    const query = parseWith(QueueQuerySchema, req.query);
    const page = await deps.db.query({
      index: "GSI1",
      partition: keys.gsi1.labReview(tenantId, query.status),
      limit: query.limit,
      cursor: query.cursor ?? null,
      scanForward: false,
    });
    const labs = page.items.map(parseLab).filter((l): l is LabResult => !!l && l.tenantId === tenantId);
    const profiles = await deps.db.batchGet(
      [...new Set(labs.map((l) => l.clientId))].map((c) => keys.clientProfile(tenantId, c)),
    );
    const byClient = new Map(profiles.map((p) => [String(p.clientId), p]));
    const items = await Promise.all(
      labs.map(async (l) => {
        const p = byClient.get(l.clientId);
        return {
          ...(await withFileUrl(deps, l)),
          clientName: String(p?.fullName ?? ""),
          clientAvatarUrl: await avatarUrlOf(deps, p?.avatarKey),
        };
      }),
    );
    return json(200, { items, nextCursor: page.nextCursor });
  }),

  /**
   * `POST /api/clients/:clientId/lab-results/:labId/review` — tahlil durumunu günceller ve diyetisyen
   * değerlendirme notunu kaydeder; not danışanın mobil Tahlil ekranında ve bildirim merkezinde görünür.
   */
  protectedRoute(
    "POST",
    "/api/clients/:clientId/lab-results/:labId/review",
    ["DIETITIAN"],
    async ({ req, params, auth, deps, log }) => {
      const scope: ClientScope = await resolveClientScope(
        auth,
        params.clientId ?? "",
        createClientDirectory(deps.db),
      );
      const input = readJsonBody(req, ReviewLabResultInputSchema);
      const item = await deps.db.get({
        PK: keys.clientRoot(scope.clientId),
        SK: keys.labSk(input.testDate, params.labId ?? ""),
      });
      const lab = item ? parseLab(item) : null;
      if (!lab || lab.tenantId !== scope.tenantId) throw notFound("Tahlil bulunamadı");

      const now = nowOf(deps).toISOString();
      const reviewed: LabResult = {
        ...lab,
        status: input.status,
        dietitianComment: input.comment ?? null,
        reviewedAt: input.status === "PENDING_REVIEW" ? null : now,
        updatedAt: now,
      };
      await deps.db.put(
        { ...toLabItem(reviewed), reviewedBy: auth.sub },
        { ConditionExpression: "updatedAt = :seen", ExpressionAttributeValues: { ":seen": lab.updatedAt } },
      );
      log.info("lab_result_reviewed", { clientId: scope.clientId, labId: lab.labId, status: input.status });
      if (input.status !== "PENDING_REVIEW") {
        await notifyClient(deps, log, {
          ...scope,
          type: "LAB_REVIEWED",
          title: `Tahliliniz ${STATUS_TEXT[input.status]}`,
          body: input.comment ?? `${lab.title} tahliliniz diyetisyeniniz tarafından incelendi.`,
          link: "/labs",
        });
      }
      return json(200, await withFileUrl(deps, reviewed));
    },
  ),
];
