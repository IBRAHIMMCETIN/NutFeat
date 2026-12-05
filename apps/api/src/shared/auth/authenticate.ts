import { AuthContextSchema, USER_ROLES, type AuthContext, type UserRole } from "@nutfeat/shared";
import { AppError, forbidden, unauthorized } from "../errors.js";
import type { Logger } from "../logger.js";
import { extractBearerToken, type JwtClaims, type TokenVerifier } from "./jwt.js";

const isRole = (v: unknown): v is UserRole =>
  typeof v === "string" && (USER_ROLES as readonly string[]).includes(v);

const optionalString = (v: unknown): string | undefined =>
  typeof v === "string" && v !== "" ? v : undefined;

/**
 * Doğrulanmış JWT claim'lerinden kimlik bağlamı üretir.
 * Rol ve kiracı YALNIZCA `custom:role`, `custom:tenantId`, `custom:clientId` claim'lerinden okunur.
 */
/** Cognito'daki Super Admin grubu; üyeleri platform yöneticisi (PLATFORM_ADMIN) yetkisi alır. */
export const SUPER_ADMIN_GROUP = "SUPER_ADMIN";

export function claimsToAuthContext(claims: JwtClaims): AuthContext {
  const groups = claims["cognito:groups"];
  const isSuperAdmin = Array.isArray(groups) && groups.includes(SUPER_ADMIN_GROUP);
  const role = isSuperAdmin ? "PLATFORM_ADMIN" : claims["custom:role"];
  if (!isRole(role)) throw forbidden("Token geçerli bir rol içermiyor");

  const candidate = {
    role,
    sub: optionalString(claims["sub"]),
    tenantId: optionalString(claims["custom:tenantId"]),
    ...(role === "CLIENT" ? { clientId: optionalString(claims["custom:clientId"]) } : {}),
  };
  const parsed = AuthContextSchema.safeParse(candidate);
  if (!parsed.success) throw forbidden("Token kiracı/danışan bilgisi eksik veya geçersiz");
  return parsed.data;
}

/** JWT middleware: Bearer token'ı doğrular ve AuthContext döner. */
export async function authenticate(
  headers: Record<string, string>,
  verifier: TokenVerifier,
  log: Logger,
): Promise<AuthContext> {
  const token = extractBearerToken(headers);
  if (!token) throw unauthorized();

  let claims: JwtClaims;
  try {
    claims = await verifier.verify(token);
  } catch (err) {
    log.warn("jwt_verification_failed", { reason: err instanceof Error ? err.name : "unknown" });
    throw new AppError(401, "INVALID_TOKEN", "Oturum geçersiz veya süresi dolmuş");
  }
  return claimsToAuthContext(claims);
}

export function assertRole(auth: AuthContext, roles: readonly UserRole[]): void {
  if (!roles.includes(auth.role)) throw forbidden();
}
