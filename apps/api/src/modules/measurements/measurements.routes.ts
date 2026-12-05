import {
  BodyMeasurementSchema,
  CreateSelfMeasurementInputSchema,
  CreateTanitaInputSchema,
  IdSchema,
  IsoDateSchema,
  SK_PREFIX,
  calculateMeasurementDeltas,
  keys,
  measurementTotalChange,
  type BodyMeasurement,
} from "@nutfeat/shared";
import { z } from "zod";
import { resolveClientScope, type ClientScope } from "../../shared/auth/guards.js";
import { createClientDirectory } from "../../shared/db/client-directory.js";
import type { Db } from "../../shared/db/dynamo.js";
import { forbidden, notFound } from "../../shared/errors.js";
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

  /** `POST /api/clients/:clientId/measurements` — danışanın kendi (ev) ölçümü: kilo, çevre ölçüleri vb. */
  protectedRoute(
    "POST",
    "/api/clients/:clientId/measurements",
    ["CLIENT"],
    async ({ req, params, auth, deps, log }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const input = readJsonBody(req, CreateSelfMeasurementInputSchema);
      const measurement: BodyMeasurement = {
        ...input,
        measurementId: newIdOf(deps),
        clientId: scope.clientId,
        tenantId: scope.tenantId,
        source: "SELF",
        createdAt: nowOf(deps).toISOString(),
      };
      await deps.db.put(toItem(measurement));
      log.info("measurement_added", { clientId: scope.clientId, source: "SELF" });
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
