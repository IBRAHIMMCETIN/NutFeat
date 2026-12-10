import {
  BodyMeasurementSchema,
  CreateSelfMeasurementInputSchema,
  CreateTanitaInputSchema,
  IdSchema,
  IsoDateSchema,
  SK_PREFIX,
  UpdateMeasurementInputSchema,
  calculateMeasurementDeltas,
  keys,
  measurementTotalChange,
  type BodyMeasurement,
  type UpdateMeasurementInput,
} from "@nutfeat/shared";
import { z } from "zod";
import { resolveClientScope, type ClientScope } from "../../shared/auth/guards.js";
import { createClientDirectory } from "../../shared/db/client-directory.js";
import type { Db } from "../../shared/db/dynamo.js";
import { AppError, forbidden, notFound } from "../../shared/errors.js";
import { parseWith, readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, newIdOf, nowOf } from "../../shared/http/types.js";
import { notifyClient } from "../notifications/notifications.service.js";

/** Bir danışanın ölçüm geçmişinde okunacak azami sayfa (100'erli → 500 ölçüm). */
const MAX_MEASUREMENT_PAGES = 5;

function toItem(m: BodyMeasurement) {
  return {
    PK: keys.clientRoot(m.clientId),
    SK: keys.tanitaSk(m.measuredAt, m.measurementId),
    GSI1PK: keys.gsi1.tenantTanita(m.tenantId),
    GSI1SK: `${m.measuredAt}#${m.clientId}#${m.measurementId}`,
    entity: "BODY_MEASUREMENT",
    ...m,
  };
}

export async function listMeasurements(db: Db, scope: ClientScope): Promise<BodyMeasurement[]> {
  const out: BodyMeasurement[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < MAX_MEASUREMENT_PAGES; i++) {
    const page: { items: Record<string, unknown>[]; nextCursor: string | null } = await db.query({
      partition: keys.clientRoot(scope.clientId),
      sortKey: { beginsWith: SK_PREFIX.tanita },
      limit: 100,
      cursor,
    });
    for (const item of page.items) {
      // Eski (Faz 0) Tanita kayıtlarında kaynak alanı yoksa TANITA kabul edilir.
      const parsed = BodyMeasurementSchema.safeParse({ source: "TANITA", ...item });
      if (parsed.success && parsed.data.tenantId === scope.tenantId) out.push(parsed.data);
    }
    cursor = page.nextCursor;
    if (!cursor) break;
  }
  return out;
}

/**
 * Ölçüme düzenlemeyi uygular: `undefined` alan korunur, `null` alan kaldırılır. Sonuç şemayla
 * yeniden doğrulanır; kimlik, kiracı, kaynak ve oluşturulma zamanı değiştirilemez.
 */
export function mergeMeasurement(
  current: BodyMeasurement,
  patch: UpdateMeasurementInput,
  now: string,
): BodyMeasurement {
  const next: Record<string, unknown> = { ...current };
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    if (v === null) delete next[k];
    else next[k] = v;
  }
  return BodyMeasurementSchema.parse({
    ...next,
    measurementId: current.measurementId,
    clientId: current.clientId,
    tenantId: current.tenantId,
    source: current.source,
    createdAt: current.createdAt,
    updatedAt: now,
  });
}

const DeleteQuerySchema = z.object({ measuredAt: IsoDateSchema });

const fmt = (n: number) => n.toLocaleString("tr-TR", { maximumFractionDigits: 1 });

export const measurementsRoutes: Route[] = [
  /** `GET /api/clients/:clientId/measurements` — tüm vücut ölçümleri (eskiden yeniye) + alan bazlı farklar. */
  protectedRoute(
    "GET",
    "/api/clients/:clientId/measurements",
    ["DIETITIAN", "CLIENT"],
    async ({ params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const items = await listMeasurements(deps.db, scope);
      return json(200, {
        items: calculateMeasurementDeltas(items),
        totalChange: measurementTotalChange(items),
      });
    },
  ),

  /**
   * `POST /api/clients/:clientId/measurements` — kilo & çevre ölçümü. Danışan kendi (ev) ölçümünü
   * (`SELF`), diyetisyen danışan adına klinik ölçümünü (`CLINIC`) girer; not alanı role göre seçilir.
   */
  protectedRoute(
    "POST",
    "/api/clients/:clientId/measurements",
    ["CLIENT", "DIETITIAN"],
    async ({ req, params, auth, deps, log }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const { clientNote, dietitianNote, ...input } = readJsonBody(req, CreateSelfMeasurementInputSchema);
      const byDietitian = auth.role === "DIETITIAN";
      const source = byDietitian ? "CLINIC" : "SELF";
      const note = byDietitian
        ? dietitianNote !== undefined
          ? { dietitianNote }
          : {}
        : clientNote !== undefined
          ? { clientNote }
          : {};
      const measurement: BodyMeasurement = {
        ...input,
        ...note,
        measurementId: newIdOf(deps),
        clientId: scope.clientId,
        tenantId: scope.tenantId,
        source,
        createdAt: nowOf(deps).toISOString(),
      };
      await deps.db.put(toItem(measurement));
      log.info("measurement_added", { clientId: scope.clientId, source });
      if (byDietitian) {
        await notifyClient(deps, log, {
          ...scope,
          type: "MEASUREMENT_ADDED",
          title: "Diyetisyeniniz yeni ölçüm ekledi",
          body: `${fmt(input.weightKg)} kg${input.waistCm ? ` · bel ${fmt(input.waistCm)} cm` : ""}`,
          link: "/measurements",
        });
      }
      return json(201, measurement);
    },
  ),

  /** `POST /api/clients/:clientId/tanita` — diyetisyenin manuel Tanita vücut analizi girişi. */
  protectedRoute(
    "POST",
    "/api/clients/:clientId/tanita",
    ["DIETITIAN"],
    async ({ req, params, auth, deps, log }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const input = readJsonBody(req, CreateTanitaInputSchema);
      const measurement: BodyMeasurement = {
        ...input,
        measurementId: newIdOf(deps),
        clientId: scope.clientId,
        tenantId: scope.tenantId,
        source: "TANITA",
        createdAt: nowOf(deps).toISOString(),
      };
      await deps.db.put(toItem(measurement));
      log.info("measurement_added", { clientId: scope.clientId, source: "TANITA" });
      await notifyClient(deps, log, {
        ...scope,
        type: "MEASUREMENT_ADDED",
        title: "Yeni Tanita ölçümünüz eklendi",
        body: `${fmt(input.weightKg)} kg · yağ %${fmt(input.bodyFatPct)} · kas ${fmt(input.muscleMassKg)} kg`,
        link: "/measurements",
      });
      return json(201, measurement);
    },
  ),

  /**
   * `PATCH /api/clients/:clientId/measurements/:measurementId?measuredAt=` — ölçümü düzenler.
   * Diyetisyen her ölçümü, danışan yalnızca kendi (SELF) ölçümünü düzenleyebilir. Tarih değişirse
   * kayıt yeni sıralama anahtarına tek transaction içinde taşınır (eski silinir, yenisi yazılır).
   */
  protectedRoute(
    "PATCH",
    "/api/clients/:clientId/measurements/:measurementId",
    ["DIETITIAN", "CLIENT"],
    async ({ req, params, auth, deps, log }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const measurementId = parseWith(IdSchema, params.measurementId);
      const { measuredAt } = parseWith(DeleteQuerySchema, req.query);
      const patch = readJsonBody(req, UpdateMeasurementInputSchema);
      const key = { PK: keys.clientRoot(scope.clientId), SK: keys.tanitaSk(measuredAt, measurementId) };
      const item = await deps.db.get(key);
      if (!item || item.tenantId !== scope.tenantId) throw notFound("Ölçüm bulunamadı");
      const current = BodyMeasurementSchema.parse({ source: "TANITA", ...item });
      if (auth.role === "CLIENT" && current.source !== "SELF") {
        throw forbidden("Tanita ölçümleri yalnızca diyetisyeniniz tarafından düzenlenebilir");
      }
      if (auth.role === "CLIENT" && patch.dietitianNote !== undefined) {
        throw forbidden("Diyetisyen notunu yalnızca diyetisyen düzenleyebilir");
      }
      const updated = mergeMeasurement(current, patch, nowOf(deps).toISOString());
      if (updated.source === "TANITA") {
        const check = CreateTanitaInputSchema.safeParse(updated);
        if (!check.success) {
          throw new AppError(
            400,
            "VALIDATION_ERROR",
            "Tanita kaydında kilo, yağ oranı ve kas kütlesi zorunludur",
          );
        }
      }
      if (updated.measuredAt === current.measuredAt) {
        await deps.db.put(toItem(updated), { ConditionExpression: "attribute_exists(PK)" });
      } else {
        await deps.db.transactWrite([
          { Delete: { Key: key, ConditionExpression: "attribute_exists(PK)" } },
          { Put: { Item: toItem(updated), ConditionExpression: "attribute_not_exists(PK)" } },
        ]);
      }
      log.info("measurement_updated", {
        clientId: scope.clientId,
        source: updated.source,
        fields: Object.keys(patch),
      });
      return json(200, updated);
    },
  ),

  /**
   * `DELETE /api/clients/:clientId/measurements/:measurementId?measuredAt=` — diyetisyen her ölçümü,
   * danışan yalnızca kendi girdiği (SELF) ölçümü silebilir; Tanita kayıtları danışana salt okunurdur.
   */
  protectedRoute(
    "DELETE",
    "/api/clients/:clientId/measurements/:measurementId",
    ["DIETITIAN", "CLIENT"],
    async ({ req, params, auth, deps, log }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const measurementId = parseWith(IdSchema, params.measurementId);
      const { measuredAt } = parseWith(DeleteQuerySchema, req.query);
      const key = { PK: keys.clientRoot(scope.clientId), SK: keys.tanitaSk(measuredAt, measurementId) };
      const item = await deps.db.get(key);
      if (!item || item.tenantId !== scope.tenantId) throw notFound("Ölçüm bulunamadı");
      if (auth.role === "CLIENT" && item.source !== "SELF") {
        throw forbidden("Tanita ölçümleri yalnızca diyetisyeniniz tarafından düzenlenebilir");
      }
      await deps.db.delete(key);
      log.info("measurement_deleted", { clientId: scope.clientId });
      return { status: 204 };
    },
  ),
];
