import {
  APPOINTMENT_TYPE_LABELS_TR,
  AppointmentSchema,
  ClientProfileSchema,
  CreateAppointmentInputSchema,
  IdSchema,
  IsoDateTimeSchema,
  SK_PREFIX,
  UpdateAppointmentInputSchema,
  formatAppointmentTr,
  keys,
  selectNextAppointment,
  toUtcIso,
  type Appointment,
} from "@nutfeat/shared";
import { z } from "zod";
import { requireTenantScope, resolveClientScope, type ClientScope } from "../../shared/auth/guards.js";
import { createClientDirectory } from "../../shared/db/client-directory.js";
import type { Db, Item } from "../../shared/db/dynamo.js";
import { badRequest, notFound } from "../../shared/errors.js";
import { parseWith, readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, newIdOf, nowOf } from "../../shared/http/types.js";
import { avatarUrlOf } from "../profile/avatar.js";
import { notifyClient } from "../notifications/notifications.service.js";

/** Takvim/danışan randevu listelerinde okunacak azami sayfa (100'erli). */
const MAX_PAGES = 5;
const DAY_MS = 86_400_000;
/** Diyetisyen takviminde tek istekte sorgulanabilecek azami aralık. */
const MAX_RANGE_DAYS = 92;

function toItem(a: Appointment): Item {
  return {
    PK: keys.clientRoot(a.clientId),
    SK: keys.appointmentSk(a.appointmentId),
    GSI1PK: keys.gsi1.tenantAppointments(a.tenantId),
    GSI1SK: keys.gsi1.appointmentSk(a.scheduledAt, a.clientId, a.appointmentId),
    entity: "APPOINTMENT",
    ...a,
  };
}

function parseAppointment(item: Item): Appointment | null {
  const parsed = AppointmentSchema.safeParse(item);
  return parsed.success ? parsed.data : null;
}

const byStart = (a: Appointment, b: Appointment) => a.scheduledAt.localeCompare(b.scheduledAt);

export async function listClientAppointments(db: Db, scope: ClientScope): Promise<Appointment[]> {
  const out: Appointment[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < MAX_PAGES; i++) {
    const page: { items: Item[]; nextCursor: string | null } = await db.query({
      partition: keys.clientRoot(scope.clientId),
      sortKey: { beginsWith: SK_PREFIX.appointment },
      limit: 100,
      cursor,
    });
    for (const item of page.items) {
      const a = parseAppointment(item);
      if (a && a.tenantId === scope.tenantId) out.push(a);
    }
    cursor = page.nextCursor;
    if (!cursor) break;
  }
  return out.sort(byStart);
}

/** Bildirim gövdesi: `8 Aralık 2026 Salı · 14:30 · Online`. */
function describe(a: Pick<Appointment, "scheduledAt" | "type">): string {
  const { date, time } = formatAppointmentTr(a.scheduledAt);
  return `${date} · ${time} · ${APPOINTMENT_TYPE_LABELS_TR[a.type]}`;
}

const RangeQuerySchema = z.object({
  from: IsoDateTimeSchema.optional(),
  to: IsoDateTimeSchema.optional(),
});

export const appointmentsRoutes: Route[] = [
  /**
   * `GET /api/appointments?from=&to=` — diyetisyenin takvimi (varsayılan: dün → 14 gün sonrası),
   * GSI1 `TENANT#t#APPT` üzerinden zaman sıralı; danışan adı/telefonu WhatsApp hatırlatması için eklenir.
   */
  protectedRoute("GET", "/api/appointments", ["DIETITIAN"], async ({ req, auth, deps }) => {
    const tenantId = requireTenantScope(auth);
    const q = parseWith(RangeQuerySchema, req.query);
    const now = nowOf(deps).getTime();
    const from = q.from ? toUtcIso(q.from) : new Date(now - DAY_MS).toISOString();
    const to = q.to ? toUtcIso(q.to) : new Date(now + 14 * DAY_MS).toISOString();
    if (to < from) throw badRequest("Bitiş, başlangıçtan önce olamaz");
    if (new Date(to).getTime() - new Date(from).getTime() > MAX_RANGE_DAYS * DAY_MS) {
      throw badRequest(`En fazla ${MAX_RANGE_DAYS} günlük aralık sorgulanabilir`);
    }

    const items: Appointment[] = [];
    let cursor: string | null = null;
    for (let i = 0; i < MAX_PAGES; i++) {
      const page: { items: Item[]; nextCursor: string | null } = await deps.db.query({
        index: "GSI1",
        partition: keys.gsi1.tenantAppointments(tenantId),
        // SK = <UTC başlangıç>#<clientId>#<id>; üst sınır `to` anındaki tüm randevuları kapsar.
        sortKey: { between: [from, `${to}#￿`] },
        limit: 100,
        cursor,
      });
      for (const item of page.items) {
        const a = parseAppointment(item);
        if (a && a.tenantId === tenantId) items.push(a);
      }
      cursor = page.nextCursor;
      if (!cursor) break;
    }

    const profiles = await deps.db.batchGet(
      [...new Set(items.map((a) => a.clientId))].map((clientId) => keys.clientProfile(tenantId, clientId)),
    );
    const clients = new Map<string, { name: string; phone: string | null; avatarKey: unknown }>();
    for (const p of profiles) {
      const parsed = ClientProfileSchema.safeParse(p);
      if (parsed.success && parsed.data.tenantId === tenantId) {
        clients.set(parsed.data.clientId, {
          name: parsed.data.fullName,
          phone: parsed.data.phone ?? null,
          avatarKey: p.avatarKey,
        });
      }
    }
    const avatars = new Map<string, string | null>();
    for (const [clientId, c] of clients) avatars.set(clientId, await avatarUrlOf(deps, c.avatarKey));

    return json(200, {
      from,
      to,
      items: items.sort(byStart).map((a) => ({
        ...a,
        clientName: clients.get(a.clientId)?.name ?? "Danışan",
        clientPhone: clients.get(a.clientId)?.phone ?? null,
        clientAvatarUrl: avatars.get(a.clientId) ?? null,
      })),
    });
  }),

  /** `GET /api/clients/:clientId/appointments` — danışanın tüm randevuları + yaklaşan sonraki randevu. */
  protectedRoute(
    "GET",
    "/api/clients/:clientId/appointments",
    ["DIETITIAN", "CLIENT"],
    async ({ params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const items = await listClientAppointments(deps.db, scope);
      return json(200, { items, next: selectNextAppointment(items, nowOf(deps)) });
    },
  ),

  /** `POST /api/clients/:clientId/appointments` — yeni randevu; danışanın bildirim merkezine düşer. */
  protectedRoute(
    "POST",
    "/api/clients/:clientId/appointments",
    ["DIETITIAN"],
    async ({ req, params, auth, deps, log }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const input = readJsonBody(req, CreateAppointmentInputSchema);
      const now = nowOf(deps).toISOString();
      const appointment: Appointment = {
        appointmentId: newIdOf(deps),
        tenantId: scope.tenantId,
        clientId: scope.clientId,
        dietitianId: auth.sub,
        scheduledAt: toUtcIso(input.scheduledAt),
        durationMinutes: input.durationMinutes,
        type: input.type,
        status: "SCHEDULED",
        ...(input.type === "ONLINE" && input.meetingUrl ? { meetingUrl: input.meetingUrl } : {}),
        ...(input.type === "IN_PERSON" && input.location ? { location: input.location } : {}),
        ...(input.notes ? { notes: input.notes } : {}),
        createdAt: now,
        updatedAt: now,
      };
      await deps.db.put(toItem(appointment), { ConditionExpression: "attribute_not_exists(PK)" });
      log.info("appointment_created", { clientId: scope.clientId, type: appointment.type });
      await notifyClient(deps, log, {
        ...scope,
        type: "APPOINTMENT",
        title: "Yeni randevunuz oluşturuldu",
        body: describe(appointment),
        link: "/",
      });
      return json(201, appointment);
    },
  ),

  /**
   * `PATCH /api/clients/:clientId/appointments/:appointmentId` — tarih/saat güncelleme, tamamlandı/iptal.
   * Tarih değişirse veya randevu iptal edilirse danışan bilgilendirilir.
   */
  protectedRoute(
    "PATCH",
    "/api/clients/:clientId/appointments/:appointmentId",
    ["DIETITIAN"],
    async ({ req, params, auth, deps, log }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const appointmentId = parseWith(IdSchema, params.appointmentId);
      const input = readJsonBody(req, UpdateAppointmentInputSchema);
      const key = { PK: keys.clientRoot(scope.clientId), SK: keys.appointmentSk(appointmentId) };
      const current = parseAppointment((await deps.db.get(key)) ?? {});
      if (!current || current.tenantId !== scope.tenantId) throw notFound("Randevu bulunamadı");

      const { meetingUrl, location, notes, scheduledAt, ...rest } = input;
      const next: Appointment = {
        ...current,
        ...rest,
        ...(scheduledAt ? { scheduledAt: toUtcIso(scheduledAt) } : {}),
        updatedAt: nowOf(deps).toISOString(),
      };
      const optional = { meetingUrl, location, notes } as const;
      for (const field of ["meetingUrl", "location", "notes"] as const) {
        const value = optional[field];
        if (value === null) delete next[field];
        else if (value !== undefined) next[field] = value;
      }
      // Tür değişince diğer türe ait alan temizlenir (online → adres, yüz yüze → link yok).
      if (next.type === "IN_PERSON") delete next.meetingUrl;
      if (next.type === "ONLINE") delete next.location;

      await deps.db.put(toItem(next), {
        ConditionExpression: "attribute_exists(PK) AND tenantId = :t",
        ExpressionAttributeValues: { ":t": scope.tenantId },
      });
      log.info("appointment_updated", { clientId: scope.clientId, status: next.status });

      const wasActive = current.status === "SCHEDULED";
      if (wasActive && next.status === "CANCELLED") {
        await notifyClient(deps, log, {
          ...scope,
          type: "APPOINTMENT",
          title: "Randevunuz iptal edildi",
          body: describe(current),
          link: "/",
        });
      } else if (next.status === "SCHEDULED" && next.scheduledAt !== current.scheduledAt) {
        await notifyClient(deps, log, {
          ...scope,
          type: "APPOINTMENT",
          title: "Randevunuz güncellendi",
          body: describe(next),
          link: "/",
        });
      }
      return json(200, next);
    },
  ),
];
