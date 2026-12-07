import {
  ClinicalNoteSchema,
  CreateClinicalNoteInputSchema,
  SK_PREFIX,
  keys,
  type ClinicalNote,
} from "@nutfeat/shared";
import { z } from "zod";
import { resolveClientScope } from "../../shared/auth/guards.js";
import { createClientDirectory } from "../../shared/db/client-directory.js";
import { parseWith, readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, newIdOf, nowOf } from "../../shared/http/types.js";

const ListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  cursor: z.string().max(1024).optional(),
});

/**
 * Klinik notlar: diyetisyenin danışana özel seans notları. Yalnızca DIETITIAN rolü erişir
 * (danışan kendi kaydını göremez); kapsam JWT'deki tenantId + DB'deki danışan kaydıyla doğrulanır.
 */
export const clinicalNotesRoutes: Route[] = [
  /** `GET /api/clients/:clientId/clinical-notes?limit=&cursor=` — en yeniden eskiye sayfalı. */
  protectedRoute(
    "GET",
    "/api/clients/:clientId/clinical-notes",
    ["DIETITIAN"],
    async ({ req, params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const q = parseWith(ListQuerySchema, req.query);
      const page = await deps.db.query({
        partition: keys.clientRoot(scope.clientId),
        sortKey: { beginsWith: SK_PREFIX.clinicalNote },
        limit: q.limit,
        cursor: q.cursor ?? null,
        scanForward: false,
      });
      const items: ClinicalNote[] = [];
      for (const item of page.items) {
        const parsed = ClinicalNoteSchema.safeParse(item);
        if (parsed.success && parsed.data.tenantId === scope.tenantId) items.push(parsed.data);
      }
      return json(200, { items, nextCursor: page.nextCursor });
    },
  ),

  /** `POST /api/clients/:clientId/clinical-notes` — değiştirilemez not kaydı ekler. */
  protectedRoute(
    "POST",
    "/api/clients/:clientId/clinical-notes",
    ["DIETITIAN"],
    async ({ req, params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const input = readJsonBody(req, CreateClinicalNoteInputSchema);
      const note: ClinicalNote = {
        id: newIdOf(deps),
        tenantId: scope.tenantId,
        clientId: scope.clientId,
        authorSub: auth.sub,
        text: input.text,
        createdAt: nowOf(deps).toISOString(),
      };
      await deps.db.put(
        {
          PK: keys.clientRoot(scope.clientId),
          SK: keys.clinicalNoteSk(note.createdAt, note.id),
          entity: "CLINICAL_NOTE",
          ...note,
        },
        { ConditionExpression: "attribute_not_exists(PK)" },
      );
      return json(201, note);
    },
  ),
];
