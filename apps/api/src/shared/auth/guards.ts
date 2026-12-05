import { IdSchema, type AuthContext } from "@nutfeat/shared";
import { badRequest, forbidden } from "../errors.js";

/** Doğrulanmış erişim kapsamı: sorgular yalnızca bu değerlerle kurulur (istek gövdesi değil). */
export interface ClientScope {
  tenantId: string;
  clientId: string;
}

/** Danışanın hangi kiracıya ait olduğunu doğrulayan port (DynamoDB üzerinden GetItem). */
export interface ClientDirectory {
  clientBelongsToTenant(tenantId: string, clientId: string): Promise<boolean>;
}

/**
 * Diyetisyen genelindeki uçlar için kiracı kapsamı (dashboard, inceleme kuyruğu vb.).
 * tenantId JWT'den gelir; gövde veya query'deki tenantId asla kullanılmaz.
 */
export function requireTenantScope(auth: AuthContext): string {
  if (auth.role !== "DIETITIAN") throw forbidden();
  return auth.tenantId;
}

/**
 * Danışan verisine erişim guard'ı (tenant & client izolasyonu):
 * - CLIENT: yalnızca JWT'deki kendi clientId'si.
 * - DIETITIAN: yalnızca kendi tenantId'sine kayıtlı danışanlar (DB'de doğrulanır).
 * - PLATFORM_ADMIN: danışan sağlık verisine erişemez (KVKK, en az yetki).
 */
export async function resolveClientScope(
  auth: AuthContext,
  rawClientId: string,
  directory: ClientDirectory,
): Promise<ClientScope> {
  const idCheck = IdSchema.safeParse(rawClientId);
  if (!idCheck.success) throw badRequest("Geçersiz danışan kimliği");
  const clientId = idCheck.data;

  switch (auth.role) {
    case "CLIENT":
      if (auth.clientId !== clientId) throw forbidden();
      return { tenantId: auth.tenantId, clientId };
    case "DIETITIAN":
      if (!(await directory.clientBelongsToTenant(auth.tenantId, clientId))) throw forbidden();
      return { tenantId: auth.tenantId, clientId };
    default:
      throw forbidden();
  }
}
