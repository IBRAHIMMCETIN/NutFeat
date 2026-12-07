import {
  CONSENT_POLICY_VERSION,
  GrantConsentInputSchema,
  PhotoPrivacyPledgeInputSchema,
  WithdrawConsentInputSchema,
  keys,
} from "@nutfeat/shared";
import { AppError, notFound } from "../../shared/errors.js";
import { readJsonBody } from "../../shared/http/body.js";
import { protectedRoute, type Route } from "../../shared/http/router.js";
import { json } from "../../shared/http/types.js";
import { deleteAllPhotos } from "../progress-photos/progress-photos.service.js";
import { buildConsentWrites, consentStateOf, listConsentHistory } from "./consent.service.js";

const assertCurrentVersion = (v: string) => {
  if (v !== CONSENT_POLICY_VERSION) {
    throw new AppError(409, "POLICY_VERSION_MISMATCH", "Onay metni güncellendi, lütfen yeni metni onaylayın");
  }
};

/**
 * KVKK onay defteri (consent ledger): granüler rıza verme / geri çekme ve diyetisyen gizlilik taahhüdü.
 * Kayıtlar daima JWT'deki tenantId/clientId altına yazılır; gövdedeki kimliklere güvenilmez.
 */
export const consentsRoutes: Route[] = [
  /** `GET /api/me/consents` — güncel durum + onay geçmişi (en yeni önce). */
  protectedRoute("GET", "/api/me/consents", ["CLIENT", "DIETITIAN"], async ({ auth, deps }) => {
    if (auth.role === "CLIENT") {
      const profile = await deps.db.get(keys.clientProfile(auth.tenantId, auth.clientId));
      return json(200, {
        policyVersion: CONSENT_POLICY_VERSION,
        state: consentStateOf(profile),
        history: await listConsentHistory(deps, keys.clientRoot(auth.clientId)),
      });
    }
    if (auth.role !== "DIETITIAN") throw new Error("unreachable");
    const tenant = await deps.db.get(keys.tenantProfile(auth.tenantId));
    return json(200, {
      policyVersion: CONSENT_POLICY_VERSION,
      state: consentStateOf(tenant),
      history: await listConsentHistory(deps, keys.tenantProfile(auth.tenantId).PK),
    });
  }),

  /** `POST /api/me/consents` — danışanın granüler açık rızası (ör. PROGRESS_PHOTOS_EXPLICIT). */
  protectedRoute("POST", "/api/me/consents", ["CLIENT"], async ({ req, auth, deps, log }) => {
    if (auth.role !== "CLIENT") throw new Error("unreachable");
    const input = readJsonBody(req, GrantConsentInputSchema);
    assertCurrentVersion(input.policyVersion);
    const profileKey = keys.clientProfile(auth.tenantId, auth.clientId);
    const profile = await deps.db.get(profileKey);
    if (!profile) throw notFound("Danışan bulunamadı");
    const { state, at, writes } = buildConsentWrites({
      deps,
      ledgerPk: keys.clientRoot(auth.clientId),
      tenantId: auth.tenantId,
      clientId: auth.clientId,
      actor: { sub: auth.sub, role: "CLIENT" },
      current: consentStateOf(profile),
      decisions: [{ type: input.type, status: "GRANTED", policyVersion: input.policyVersion }],
    });
    await deps.db.transactWrite([
      ...writes,
      {
        Update: {
          Key: profileKey,
          UpdateExpression: "SET consents = :c, updatedAt = :now",
          ConditionExpression: "attribute_exists(PK)",
          ExpressionAttributeValues: { ":c": state, ":now": at },
        },
      },
    ]);
    log.info("consent_granted", {
      clientId: auth.clientId,
      type: input.type,
      policyVersion: input.policyVersion,
    });
    return json(200, { state });
  }),

  /**
   * `POST /api/me/consents/withdraw` — gelişim fotoğrafı rızasını geri çeker ve tüm fotoğrafları
   * S3 + veritabanından kalıcı olarak siler. Geri çekme önce kaydedilir (yeni yükleme anında durur).
   */
  protectedRoute("POST", "/api/me/consents/withdraw", ["CLIENT"], async ({ req, auth, deps, log }) => {
    if (auth.role !== "CLIENT") throw new Error("unreachable");
    const input = readJsonBody(req, WithdrawConsentInputSchema);
    const profileKey = keys.clientProfile(auth.tenantId, auth.clientId);
    const profile = await deps.db.get(profileKey);
    if (!profile) throw notFound("Danışan bulunamadı");
    const current = consentStateOf(profile);
    const { state, at, writes } = buildConsentWrites({
      deps,
      ledgerPk: keys.clientRoot(auth.clientId),
      tenantId: auth.tenantId,
      clientId: auth.clientId,
      actor: { sub: auth.sub, role: "CLIENT" },
      current,
      decisions: [
        {
          type: input.type,
          status: "WITHDRAWN",
          policyVersion: current[input.type]?.policyVersion ?? CONSENT_POLICY_VERSION,
        },
      ],
    });
    await deps.db.transactWrite([
      ...writes,
      {
        Update: {
          Key: profileKey,
          UpdateExpression: "SET consents = :c, updatedAt = :now",
          ConditionExpression: "attribute_exists(PK)",
          ExpressionAttributeValues: { ":c": state, ":now": at },
        },
      },
    ]);
    const purge = await deleteAllPhotos(deps, { tenantId: auth.tenantId, clientId: auth.clientId });
    log.info("consent_withdrawn", { clientId: auth.clientId, type: input.type, ...purge });
    return json(200, { state, ...purge });
  }),

  /** `POST /api/me/photo-privacy-pledge` — diyetisyenin tek seferlik KVKK & Danışan Mahremiyeti Taahhütnamesi. */
  protectedRoute("POST", "/api/me/photo-privacy-pledge", ["DIETITIAN"], async ({ req, auth, deps, log }) => {
    if (auth.role !== "DIETITIAN") throw new Error("unreachable");
    const input = readJsonBody(req, PhotoPrivacyPledgeInputSchema);
    assertCurrentVersion(input.policyVersion);
    const tenantKey = keys.tenantProfile(auth.tenantId);
    const tenant = await deps.db.get(tenantKey);
    if (!tenant) throw notFound("Diyetisyen profili bulunamadı");
    const { state, at, writes } = buildConsentWrites({
      deps,
      ledgerPk: tenantKey.PK,
      tenantId: auth.tenantId,
      actor: { sub: auth.sub, role: "DIETITIAN" },
      current: consentStateOf(tenant),
      decisions: [
        { type: "DIETITIAN_PHOTO_CONFIDENTIALITY", status: "GRANTED", policyVersion: input.policyVersion },
      ],
    });
    await deps.db.transactWrite([
      ...writes,
      {
        Update: {
          Key: tenantKey,
          UpdateExpression: "SET consents = :c",
          ConditionExpression: "attribute_exists(PK)",
          ExpressionAttributeValues: { ":c": state },
        },
      },
    ]);
    log.info("photo_privacy_pledge_accepted", { tenantId: auth.tenantId });
    return json(200, { state, acceptedAt: at });
  }),
];
