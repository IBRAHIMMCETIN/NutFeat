import {
  ClientProfileSchema,
  NotificationSchema,
  SK_PREFIX,
  keys,
  type AppNotification,
  type NotificationPrefs,
  type NotificationType,
} from "@nutfeat/shared";
import type { Logger } from "../../shared/logger.js";
import { randomUUID } from "node:crypto";
import { nowOf, type AppDeps } from "../../shared/http/types.js";

/** Bildirim türünün bağlı olduğu tercih anahtarı (danışan kapattıysa push gönderilmez). */
const PREF_BY_TYPE: Partial<Record<NotificationType, keyof NotificationPrefs>> = {
  MEAL_REVIEWED: "dietitianComments",
  LAB_REVIEWED: "dietitianComments",
  PLAN_PUBLISHED: "dietitianComments",
  MEASUREMENT_ADDED: "dietitianComments",
  MESSAGE: "dietitianComments",
};

export interface NotifyInput {
  tenantId: string;
  clientId: string;
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
}

/**
 * Danışana uygulama içi bildirim yazar (bildirim merkezi) ve kayıtlı cihazlarına Expo push gönderir.
 * En iyi çaba: bildirim hatası asla ana işlemi (inceleme, plan yayınlama…) başarısız kılmaz.
 */
export async function notifyClient(deps: AppDeps, log: Logger, input: NotifyInput): Promise<void> {
  try {
    const now = nowOf(deps).toISOString();
    const notification: AppNotification = {
      notificationId: randomUUID(),
      type: input.type,
      title: input.title,
      body: input.body.length > 300 ? `${input.body.slice(0, 297)}...` : input.body,
      ...(input.link ? { link: input.link } : {}),
      createdAt: now,
    };
    await deps.db.put({
      PK: keys.clientRoot(input.clientId),
      SK: keys.notificationSk(now, notification.notificationId),
      entity: "NOTIFICATION",
      tenantId: input.tenantId,
      clientId: input.clientId,
      ...notification,
    });

    if (!deps.push) return;
    const prefKey = PREF_BY_TYPE[input.type];
    if (prefKey) {
      const profileItem = await deps.db.get(keys.clientProfile(input.tenantId, input.clientId));
      const profile = profileItem ? ClientProfileSchema.safeParse(profileItem) : null;
      if (profile?.success && profile.data.notificationPrefs[prefKey] === false) return;
    }
    const tokens = await deps.db.query({
      partition: keys.clientRoot(input.clientId),
      sortKey: { beginsWith: SK_PREFIX.pushToken },
      limit: 10,
    });
    const to = tokens.items.map((t) => t.expoPushToken).filter((t): t is string => typeof t === "string");
    await deps.push.send(
      to.map((token) => ({
        to: token,
        title: notification.title,
        body: notification.body,
        data: { link: notification.link ?? "/", type: notification.type },
      })),
    );
  } catch (err) {
    log.warn("notification_failed", { type: input.type, error: err instanceof Error ? err.name : "unknown" });
  }
}

export function parseNotification(item: Record<string, unknown>): AppNotification | null {
  const parsed = NotificationSchema.safeParse(item);
  return parsed.success ? parsed.data : null;
}
