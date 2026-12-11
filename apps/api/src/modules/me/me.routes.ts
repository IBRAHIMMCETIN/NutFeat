import {
  CONSENT_POLICY_VERSION,
  KvkkConsentInputSchema,
  USER_ROLES,
  hasActiveConsent,
  isOnboardingConsentComplete,
  isoDateInTimeZone,
  keys,
  progressPhotoEligibility,
} from "@nutfeat/shared";
import { readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { notFound } from "../../shared/errors.js";
import { json, nowOf } from "../../shared/http/types.js";
import { ClientsRepository } from "../clients/clients.repository.js";
import { buildConsentWrites, consentStateOf } from "../consents/consent.service.js";
import { avatarUrlOf, clinicLogoUrlOf } from "../profile/avatar.js";

const TENANT_PROFILE_FIELDS = [
  "name",
  "title",
  "clinicName",
  "email",
  "status",
  "brandSettings",
  "clientQuota",
  "createdAt",
] as const;

const str = (v: unknown): string | null => (typeof v === "string" && v !== "" ? v : null);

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
      const [profile, tenant] = await Promise.all([
        new ClientsRepository(deps.db).get(auth.tenantId, auth.clientId),
        deps.db.get(keys.tenantProfile(auth.tenantId)),
      ]);
      return json(200, {
        ...identity,
        displayName: str(profile?.fullName),
        profile,
        avatarUrl: await avatarUrlOf(deps, profile?.avatarKey),
        /** Genel aydınlatma + sağlık verisi açık rızası yürürlükteki metin sürümüyle verilmemişse true. */
        kvkkConsentRequired: !isOnboardingConsentComplete(profile),
        consents: consentStateOf(profile),
        consentPolicyVersion: CONSENT_POLICY_VERSION,
        progressPhotos: {
          consentGranted: hasActiveConsent(consentStateOf(profile), "PROGRESS_PHOTOS_EXPLICIT"),
          eligibility: progressPhotoEligibility(
            typeof profile?.birthDate === "string" ? profile.birthDate : null,
            isoDateInTimeZone(nowOf(deps)),
          ),
        },
        /** İlk kurulum: danışan beslenme tercihleri adımını henüz kaydetmedi/atlamadı. */
        dietaryOnboardingRequired: !!profile && !profile.dietaryCompletedAt,
        dietitian: tenant
          ? {
              name: str(tenant.name) ?? "Diyetisyeniniz",
              title: str(tenant.title),
              clinicName: str(tenant.clinicName),
              avatarUrl: await avatarUrlOf(deps, tenant.avatarKey),
              clinicLogoUrl: await clinicLogoUrlOf(deps, tenant.clinicLogoKey),
            }
          : null,
      });
    }

    if (auth.role === "DIETITIAN") {
      const item = await deps.db.get(keys.tenantProfile(auth.tenantId));
      const profile = item
        ? Object.fromEntries(TENANT_PROFILE_FIELDS.filter((f) => f in item).map((f) => [f, item[f]]))
        : null;
      // Görünen ad daima veritabanındaki güncel profilden gelir (Cognito token'ındaki `name` eskimiş olabilir).
      return json(200, {
        ...identity,
        displayName: str(item?.name),
        profile,
        /** Danışan fotoğraflarını ilk kez görüntülemeden önce tek seferlik gizlilik taahhüdü gerekir. */
        photoPledgeRequired: !hasActiveConsent(
          consentStateOf(item),
          "DIETITIAN_PHOTO_CONFIDENTIALITY",
          CONSENT_POLICY_VERSION,
        ),
        avatarUrl: await avatarUrlOf(deps, item?.avatarKey),
        /** PDF antetinde öne çıkan klinik/marka logosu (white-label); yüklenmediyse `null`. */
        clinicLogoUrl: await clinicLogoUrlOf(deps, item?.clinicLogoKey),
        /** Bildirim zili en son açıldığında (bu andan sonra gelen inceleme/tahliller okunmamış sayılır). */
        notificationsSeenAt: str(item?.notificationsSeenAt),
      });
    }

    return json(200, { ...identity, displayName: null, profile: null });
  }),

  /**
   * `POST /api/me/kvkk-consent` — danışanın Aydınlatma Metni ve sağlık verisi açık rıza onayı (sürüm numaralı).
   * İlk onayda davetli (INVITED) danışan ACTIVE olur. Kayıt daima JWT'deki tenantId/clientId ile güncellenir.
   */
  protectedRoute("POST", "/api/me/kvkk-consent", ["CLIENT"], async ({ req, auth, deps, log }) => {
    if (auth.role !== "CLIENT") throw new Error("unreachable");
    const input = readJsonBody(req, KvkkConsentInputSchema);
    const profileKey = keys.clientProfile(auth.tenantId, auth.clientId);
    const profile = await deps.db.get(profileKey);
    if (!profile) throw notFound("Danışan bulunamadı");
    // Ayrıştırılmış onay defteri: genel aydınlatma/kullanım koşulları ve sağlık verisi açık rızası ayrı kayıtlardır.
    const {
      state,
      at: now,
      writes,
    } = buildConsentWrites({
      deps,
      ledgerPk: keys.clientRoot(auth.clientId),
      tenantId: auth.tenantId,
      clientId: auth.clientId,
      actor: { sub: auth.sub, role: "CLIENT" },
      current: consentStateOf(profile),
      decisions: [
        { type: "KVKK_GENERAL", status: "GRANTED", policyVersion: input.disclosureVersion },
        { type: "HEALTH_DATA_EXPLICIT", status: "GRANTED", policyVersion: input.explicitConsentVersion },
      ],
    });
    await deps.db.transactWrite([
      ...writes,
      {
        Update: {
          Key: profileKey,
          UpdateExpression:
            "SET kvkkAcceptedAt = :now, kvkkDisclosureVersion = :dv, kvkkExplicitConsentVersion = :ev, consents = :c, #status = :active, updatedAt = :now",
          ConditionExpression: "attribute_exists(PK)",
          ExpressionAttributeNames: { "#status": "status" },
          ExpressionAttributeValues: {
            ":now": now,
            ":dv": input.disclosureVersion,
            ":ev": input.explicitConsentVersion,
            ":c": state,
            ":active": "ACTIVE",
          },
        },
      },
    ]);
    log.info("kvkk_consent_recorded", {
      clientId: auth.clientId,
      disclosureVersion: input.disclosureVersion,
    });
    return json(200, { kvkkAcceptedAt: now, consents: state });
  }),
];
