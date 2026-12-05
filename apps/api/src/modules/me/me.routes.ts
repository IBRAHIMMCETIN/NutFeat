import { KvkkConsentInputSchema, USER_ROLES, keys } from "@nutfeat/shared";
import { readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json, nowOf } from "../../shared/http/types.js";
import { ClientsRepository } from "../clients/clients.repository.js";

const TENANT_PROFILE_FIELDS = [
  "name",
  "clinicName",
  "email",
  "status",
  "brandSettings",
  "createdAt",
] as const;

/**
 * `GET /api/me` — JWT'den çözülen kimlik + kullanıcının kendi profili.
 * Profil daima JWT'deki tenantId/clientId ile okunur; başka bir kaydı okumak mümkün değildir.
 */
export const meRoutes: Route[] = [
  protectedRoute("GET", "/api/me", USER_ROLES, async ({ auth, deps }) => {
    const identity = {
      sub: auth.sub,
      role: auth.role,
      tenantId: auth.tenantId ?? null,
      clientId: auth.role === "CLIENT" ? auth.clientId : null,
    };

    if (auth.role === "CLIENT") {
      const profile = await new ClientsRepository(deps.db).get(auth.tenantId, auth.clientId);
      return json(200, {
        ...identity,
        profile,
        kvkkConsentRequired: !profile?.kvkkAcceptedAt,
      });
    }

    if (auth.role === "DIETITIAN") {
      const item = await deps.db.get(keys.tenantProfile(auth.tenantId));
      const profile = item
        ? Object.fromEntries(TENANT_PROFILE_FIELDS.filter((f) => f in item).map((f) => [f, item[f]]))
        : null;
      return json(200, { ...identity, profile });
    }

    return json(200, { ...identity, profile: null });
  }),

  /**
   * `POST /api/me/kvkk-consent` — danışanın Aydınlatma Metni ve sağlık verisi açık rıza onayı (sürüm numaralı).
   * İlk onayda davetli (INVITED) danışan ACTIVE olur. Kayıt daima JWT'deki tenantId/clientId ile güncellenir.
   */
  protectedRoute("POST", "/api/me/kvkk-consent", ["CLIENT"], async ({ req, auth, deps, log }) => {
    if (auth.role !== "CLIENT") throw new Error("unreachable");
    const input = readJsonBody(req, KvkkConsentInputSchema);
    const now = nowOf(deps).toISOString();
    await deps.db.update({
      Key: keys.clientProfile(auth.tenantId, auth.clientId),
      UpdateExpression:
        "SET kvkkAcceptedAt = :now, kvkkDisclosureVersion = :dv, kvkkExplicitConsentVersion = :ev, #status = :active, updatedAt = :now",
      ConditionExpression: "attribute_exists(PK)",
      ExpressionAttributeNames: { "#status": "status" },
      ExpressionAttributeValues: {
        ":now": now,
        ":dv": input.disclosureVersion,
        ":ev": input.explicitConsentVersion,
        ":active": "ACTIVE",
      },
    });
    log.info("kvkk_consent_recorded", {
      clientId: auth.clientId,
      disclosureVersion: input.disclosureVersion,
    });
    return json(200, { kvkkAcceptedAt: now });
  }),
];
