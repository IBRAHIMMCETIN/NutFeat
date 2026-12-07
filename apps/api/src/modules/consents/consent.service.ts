import {
  ConsentRecordSchema,
  ConsentStateSchema,
  SK_PREFIX,
  hasHealthDataConsent,
  keys,
  type ConsentRecord,
  type ConsentState,
  type ConsentStatus,
  type ConsentType,
} from "@nutfeat/shared";
import type { ClientScope } from "../../shared/auth/guards.js";
import type { Item, TransactItemInput } from "../../shared/db/dynamo.js";
import { AppError, notFound } from "../../shared/errors.js";
import { newIdOf, nowOf, type AppDeps } from "../../shared/http/types.js";

export interface ConsentDecision {
  type: ConsentType;
  status: ConsentStatus;
  policyVersion: string;
}

export interface ConsentActor {
  sub: string;
  role: "CLIENT" | "DIETITIAN";
}

/** Profil kaydındaki `consents` özetini güvenle okur (bozuk veri → boş durum). */
export function consentStateOf(item: Item | null | undefined): ConsentState {
  const parsed = ConsentStateSchema.safeParse(item?.consents ?? {});
  return parsed.success ? parsed.data : {};
}

/**
 * Onay defteri yazımlarını hazırlar: her karar için değiştirilemez bir `CONSENT#…` olayı (Put, çakışmasız)
 * ve profildeki güncel durumun yeni hali. Çağıran, profil güncellemesini aynı TransactWriteItems'a ekler.
 */
export function buildConsentWrites(input: {
  deps: AppDeps;
  ledgerPk: string;
  tenantId: string;
  clientId?: string;
  actor: ConsentActor;
  current: ConsentState;
  decisions: readonly ConsentDecision[];
}): { state: ConsentState; at: string; writes: TransactItemInput[]; records: ConsentRecord[] } {
  const at = nowOf(input.deps).toISOString();
  const state: ConsentState = { ...input.current };
  const records: ConsentRecord[] = [];
  const writes: TransactItemInput[] = input.decisions.map((d) => {
    const record: ConsentRecord = {
      consentId: newIdOf(input.deps),
      type: d.type,
      status: d.status,
      policyVersion: d.policyVersion,
      acceptedAt: at,
      tenantId: input.tenantId,
      ...(input.clientId ? { clientId: input.clientId } : {}),
      actorSub: input.actor.sub,
      actorRole: input.actor.role,
    };
    records.push(record);
    state[d.type] = { status: d.status, policyVersion: d.policyVersion, at };
    return {
      Put: {
        Item: {
          PK: input.ledgerPk,
          SK: keys.consentSk(d.type, at, record.consentId),
          entity: "CONSENT",
          ...record,
        },
        ConditionExpression: "attribute_not_exists(PK)",
      },
    };
  });
  return { state, at, writes, records };
}

/** Danışanın onay defteri geçmişi (en yeni önce, en fazla 100 kayıt). */
export async function listConsentHistory(deps: AppDeps, ledgerPk: string): Promise<ConsentRecord[]> {
  const page = await deps.db.query({
    partition: ledgerPk,
    sortKey: { beginsWith: SK_PREFIX.consent },
    limit: 100,
    scanForward: false,
  });
  return page.items
    .map((i) => ConsentRecordSchema.safeParse(i))
    .flatMap((p) => (p.success ? [p.data] : []))
    .sort((a, b) => b.acceptedAt.localeCompare(a.acceptedAt));
}

/**
 * Özel nitelikli sağlık verisi yazımı öncesi kapı: danışanın açık rızası yoksa 403.
 * (KVKK m.6 — açık rıza olmadan sağlık verisi kaydedilmez.) Profil kaydını döner.
 */
export async function requireHealthDataConsent(deps: AppDeps, scope: ClientScope): Promise<Item> {
  const profile = await deps.db.get(keys.clientProfile(scope.tenantId, scope.clientId));
  if (!profile) throw notFound("Danışan bulunamadı");
  if (!hasHealthDataConsent(profile as Parameters<typeof hasHealthDataConsent>[0])) {
    throw new AppError(
      403,
      "HEALTH_CONSENT_REQUIRED",
      "Sağlık verilerinizin işlenmesine açık rıza vermeden bu kaydı oluşturamazsınız",
    );
  }
  return profile;
}
