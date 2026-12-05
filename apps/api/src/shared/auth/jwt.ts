import { CognitoJwtVerifier } from "aws-jwt-verify";
import type { AppConfig } from "../config.js";

export type JwtClaims = Record<string, unknown>;

/** JWT doğrulayıcı soyutlaması; testlerde sahte doğrulayıcı enjekte edilir. */
export interface TokenVerifier {
  /** İmza, süre, issuer, audience/client_id ve token_use doğrulanır; geçersizse hata fırlatır. */
  verify(token: string): Promise<JwtClaims>;
}

/**
 * Cognito User Pool JWT doğrulayıcı (JWKS önbellekli). Lambda soğuk başlangıcında bir kez oluşturulur.
 * Not: API Gateway JWT Authorizer önde olsa bile token burada tekrar doğrulanır (derinlemesine savunma;
 * yerelde ve testte aynı kod yolu çalışır).
 */
export function createCognitoVerifier(config: AppConfig): TokenVerifier {
  const verifier = CognitoJwtVerifier.create({
    userPoolId: config.cognito.userPoolId,
    clientId: config.cognito.appClientId,
    tokenUse: config.cognito.tokenUse,
  });
  return {
    async verify(token) {
      const payload = await verifier.verify(token);
      return payload as unknown as JwtClaims;
    },
  };
}

/** `Authorization: Bearer <token>` başlığından token'ı çıkarır. */
export function extractBearerToken(headers: Record<string, string>): string | null {
  const value = headers["authorization"];
  if (!value) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(value.trim());
  return match?.[1] ?? null;
}
