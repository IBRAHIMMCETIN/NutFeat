import {
  ClientProfileSchema,
  ListMessagesQuerySchema,
  MessageSchema,
  MessageThreadSchema,
  SK_PREFIX,
  SendMessageInputSchema,
  keys,
  messagePreview,
  messageReadAt,
  threadFieldsFor,
  type Message,
  type MessageSenderRole,
  type MessageThread,
  type MessageThreadSummary,
  type MessagesPage,
} from "@nutfeat/shared";
import { requireTenantScope, resolveClientScope, type ClientScope } from "../../shared/auth/guards.js";
import { createClientDirectory } from "../../shared/db/client-directory.js";
import type { Db, Item } from "../../shared/db/dynamo.js";
import { forbidden } from "../../shared/errors.js";
import { parseWith, readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, newIdOf, nowOf } from "../../shared/http/types.js";
import { notifyClient } from "../notifications/notifications.service.js";

/** Diyetisyen konuşma kutusunda okunacak azami sayfa (100'erli). */
const MAX_THREAD_PAGES = 5;

const threadKey = (clientId: string) => ({ PK: keys.clientRoot(clientId), SK: keys.messageThreadSk() });

/** Mesajlaşma yalnızca diyetisyen ↔ danışan arasındadır; rol JWT'den gelir. */
function senderRoleOf(role: string): MessageSenderRole {
  if (role === "DIETITIAN" || role === "CLIENT") return role;
  throw forbidden();
}

function parseThread(item: Item | null | undefined): MessageThread | null {
  if (!item) return null;
  const parsed = MessageThreadSchema.safeParse(item);
  return parsed.success ? parsed.data : null;
}

async function getThread(db: Db, scope: ClientScope, consistentRead = false): Promise<MessageThread | null> {
  const thread = parseThread(await db.get(threadKey(scope.clientId), { consistentRead }));
  return thread && thread.tenantId === scope.tenantId ? thread : null;
}

/** Danışanın diyetisyeni: konuşmada kayıtlıysa o, değilse kiracı profilindeki Cognito `sub`. */
async function dietitianIdOf(db: Db, tenantId: string, thread: MessageThread | null): Promise<string> {
  if (thread) return thread.dietitianId;
  const tenant = await db.get(keys.tenantProfile(tenantId));
  const sub = tenant?.cognitoSub;
  return typeof sub === "string" && sub ? sub : tenantId;
}

export const messagesRoutes: Route[] = [
  /**
   * `GET /api/clients/:clientId/messages?limit=&cursor=` — konuşma, en yeniden eskiye sayfalı.
   * `readAt` her mesaj için alıcının okunma işaretçisinden türetilir.
   */
  protectedRoute(
    "GET",
    "/api/clients/:clientId/messages",
    ["DIETITIAN", "CLIENT"],
    async ({ req, params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const reader = senderRoleOf(auth.role);
      const q = parseWith(ListMessagesQuerySchema, req.query);
      const [page, thread] = await Promise.all([
        deps.db.query({
          partition: keys.clientRoot(scope.clientId),
          sortKey: { beginsWith: SK_PREFIX.message },
          limit: q.limit,
          cursor: q.cursor ?? null,
          scanForward: false,
        }),
        getThread(deps.db, scope),
      ]);
      const items: Message[] = [];
      for (const item of page.items) {
        const parsed = MessageSchema.safeParse(item);
        if (!parsed.success || parsed.data.tenantId !== scope.tenantId) continue;
        const { readAt: _stored, ...message } = parsed.data;
        const readAt = messageReadAt(message, thread);
        items.push(readAt ? { ...message, readAt } : message);
      }
      const body: MessagesPage = {
        items,
        nextCursor: page.nextCursor,
        unread: thread ? thread[threadFieldsFor(reader).unread] : 0,
      };
      return json(200, body);
    },
  ),

  /**
   * `POST /api/clients/:clientId/messages` — mesaj + konuşma özeti tek transaction'da yazılır
   * (karşı tarafın okunmamış sayacı atomik artar). Diyetisyen yazarsa danışana bildirim düşer.
   */
  protectedRoute(
    "POST",
    "/api/clients/:clientId/messages",
    ["DIETITIAN", "CLIENT"],
    async ({ req, params, auth, deps, log }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const senderRole = senderRoleOf(auth.role);
      const input = readJsonBody(req, SendMessageInputSchema);
      const thread = await getThread(deps.db, scope, true);
      const dietitianId =
        senderRole === "DIETITIAN" ? auth.sub : await dietitianIdOf(deps.db, scope.tenantId, thread);
      const now = nowOf(deps).toISOString();
      const message: Message = {
        id: newIdOf(deps),
        tenantId: scope.tenantId,
        clientId: scope.clientId,
        dietitianId,
        senderRole,
        text: input.text,
        createdAt: now,
      };
      const recipient = threadFieldsFor(senderRole === "DIETITIAN" ? "CLIENT" : "DIETITIAN");

      await deps.db.transactWrite([
        {
          Put: {
            Item: {
              PK: keys.clientRoot(scope.clientId),
              SK: keys.messageSk(now, message.id),
              entity: "MESSAGE",
              ...message,
            },
            ConditionExpression: "attribute_not_exists(PK)",
          },
        },
        {
          Update: {
            Key: threadKey(scope.clientId),
            UpdateExpression:
              "SET #entity = :entity, #tenantId = :tenantId, #clientId = :clientId, #dietitianId = :dietitianId, " +
              "#lastAt = :now, #lastText = :text, #lastRole = :role, #gsiPk = :gsiPk, #gsiSk = :gsiSk, " +
              "#senderUnread = :zero ADD #recipientUnread :one",
            // Başka kiracıya ait (bozuk) bir konuşma kaydının üzerine asla yazılmaz.
            ConditionExpression: "attribute_not_exists(PK) OR #tenantId = :tenantId",
            ExpressionAttributeNames: {
              "#entity": "entity",
              "#tenantId": "tenantId",
              "#clientId": "clientId",
              "#dietitianId": "dietitianId",
              "#lastAt": "lastMessageAt",
              "#lastText": "lastMessageText",
              "#lastRole": "lastSenderRole",
              "#gsiPk": "GSI1PK",
              "#gsiSk": "GSI1SK",
              "#senderUnread": threadFieldsFor(senderRole).unread,
              "#recipientUnread": recipient.unread,
            },
            ExpressionAttributeValues: {
              ":entity": "MESSAGE_THREAD",
              ":tenantId": scope.tenantId,
              ":clientId": scope.clientId,
              ":dietitianId": dietitianId,
              ":now": now,
              ":text": messagePreview(input.text),
              ":role": senderRole,
              ":gsiPk": keys.gsi1.tenantMessageThreads(scope.tenantId),
              ":gsiSk": keys.gsi1.messageThreadSk(now, scope.clientId),
              ":zero": 0,
              ":one": 1,
            },
          },
        },
      ]);
      // Metin KVKK gereği loglanmaz; yalnızca uzunluk.
      log.info("message_sent", { clientId: scope.clientId, senderRole, length: input.text.length });

      if (senderRole === "DIETITIAN") {
        await notifyClient(deps, log, {
          ...scope,
          type: "MESSAGE",
          title: "Diyetisyeninizden yeni mesaj",
          body: messagePreview(input.text, 140),
          link: "/messages",
        });
      }
      return json(201, message);
    },
  ),

  /**
   * `PATCH /api/clients/:clientId/messages/read` — isteği yapan tarafın okunmamış sayacını sıfırlar
   * ve okunma işaretçisini şimdiye çeker (karşı tarafın o ana kadarki tüm mesajları okundu sayılır).
   */
  protectedRoute(
    "PATCH",
    "/api/clients/:clientId/messages/read",
    ["DIETITIAN", "CLIENT"],
    async ({ params, auth, deps }) => {
      const scope = await resolveClientScope(auth, params.clientId ?? "", createClientDirectory(deps.db));
      const reader = threadFieldsFor(senderRoleOf(auth.role));
      const thread = await getThread(deps.db, scope, true);
      if (!thread) return json(200, { readAt: null });
      const now = nowOf(deps).toISOString();
      await deps.db.update({
        Key: threadKey(scope.clientId),
        UpdateExpression: "SET #unread = :zero, #readAt = :now",
        ConditionExpression: "attribute_exists(PK) AND tenantId = :t",
        ExpressionAttributeNames: { "#unread": reader.unread, "#readAt": reader.readAt },
        ExpressionAttributeValues: { ":zero": 0, ":now": now, ":t": scope.tenantId },
      });
      return json(200, { readAt: now });
    },
  ),

  /**
   * `GET /api/messages/threads` — diyetisyenin konuşma kutusu (son mesaja göre en yeni üstte),
   * danışan adlarıyla ve toplam okunmamış sayısıyla (menü rozeti).
   */
  protectedRoute("GET", "/api/messages/threads", ["DIETITIAN"], async ({ auth, deps }) => {
    const tenantId = requireTenantScope(auth);
    const threads: MessageThread[] = [];
    let cursor: string | null = null;
    for (let i = 0; i < MAX_THREAD_PAGES; i++) {
      const page: { items: Item[]; nextCursor: string | null } = await deps.db.query({
        index: "GSI1",
        partition: keys.gsi1.tenantMessageThreads(tenantId),
        limit: 100,
        cursor,
        scanForward: false,
      });
      for (const item of page.items) {
        const t = parseThread(item);
        if (t && t.tenantId === tenantId) threads.push(t);
      }
      cursor = page.nextCursor;
      if (!cursor) break;
    }

    const profiles = await deps.db.batchGet(threads.map((t) => keys.clientProfile(tenantId, t.clientId)));
    const names = new Map<string, string>();
    for (const p of profiles) {
      const parsed = ClientProfileSchema.safeParse(p);
      if (parsed.success && parsed.data.tenantId === tenantId) {
        names.set(parsed.data.clientId, parsed.data.fullName);
      }
    }
    const items: MessageThreadSummary[] = threads
      .filter((t) => names.has(t.clientId))
      .map((t) => ({ ...t, clientName: names.get(t.clientId)! }));
    return json(200, {
      items,
      totalUnread: items.reduce((sum, t) => sum + t.unreadByDietitian, 0),
    });
  }),
];
