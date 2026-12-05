/**
 * Tarayıcı ve React Native'de çalışan, bağımlılıksız Cognito User Pool istemcisi
 * (USER_PASSWORD_AUTH + NEW_PASSWORD_REQUIRED + REFRESH_TOKEN_AUTH). Yalnızca `fetch` kullanır.
 */

export interface AuthTokens {
  idToken: string;
  accessToken: string;
  refreshToken: string;
  /** ID token'ın bitiş zamanı (epoch ms). */
  expiresAt: number;
}

export type SignInResult =
  { kind: "tokens"; tokens: AuthTokens } | { kind: "newPasswordRequired"; session: string };

export class CognitoAuthError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "CognitoAuthError";
  }
}

/** Cognito hata kodlarının kullanıcıya gösterilecek Türkçe karşılıkları. */
const MESSAGES_TR: Record<string, string> = {
  NotAuthorizedException: "E-posta veya şifre hatalı.",
  UserNotFoundException: "E-posta veya şifre hatalı.",
  PasswordResetRequiredException: "Şifrenizi sıfırlamanız gerekiyor.",
  UserNotConfirmedException: "Hesabınız henüz doğrulanmadı.",
  InvalidPasswordException:
    "Yeni şifre en az 8 karakter olmalı; büyük harf, küçük harf ve rakam içermelidir.",
  TooManyRequestsException: "Çok fazla deneme yapıldı, lütfen biraz sonra tekrar deneyin.",
  LimitExceededException: "Çok fazla deneme yapıldı, lütfen biraz sonra tekrar deneyin.",
};

interface InitiateAuthResponse {
  AuthenticationResult?: { IdToken: string; AccessToken: string; RefreshToken?: string; ExpiresIn: number };
  ChallengeName?: string;
  Session?: string;
}

/** JWT payload'ını imza doğrulamadan çözer (yalnızca UI için; yetki kararı API'de verilir). */
export function decodeJwtPayload(token: string): Record<string, unknown> {
  const part = token.split(".")[1];
  if (!part) throw new Error("Geçersiz JWT");
  const base64 = part
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(part.length / 4) * 4, "=");
  const binary = globalThis.atob(base64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
}

export class CognitoAuthClient {
  private readonly endpoint: string;

  constructor(
    private readonly config: { region: string; clientId: string },
    private readonly fetchImpl: typeof fetch = (...args) => globalThis.fetch(...args),
  ) {
    this.endpoint = `https://cognito-idp.${config.region}.amazonaws.com/`;
  }

  private async call<T>(target: string, body: Record<string, unknown>): Promise<T> {
    const res = await this.fetchImpl(this.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-amz-json-1.1",
        "X-Amz-Target": `AWSCognitoIdentityProviderService.${target}`,
      },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const rawType = typeof data.__type === "string" ? data.__type : "UnknownError";
      const code = rawType.split("#").pop() ?? rawType;
      throw new CognitoAuthError(code, MESSAGES_TR[code] ?? "Giriş sırasında bir hata oluştu.");
    }
    return data as T;
  }

  private toTokens(
    result: NonNullable<InitiateAuthResponse["AuthenticationResult"]>,
    refreshToken?: string,
  ): AuthTokens {
    const refresh = result.RefreshToken ?? refreshToken;
    if (!refresh) throw new CognitoAuthError("MissingRefreshToken", "Oturum bilgisi eksik.");
    return {
      idToken: result.IdToken,
      accessToken: result.AccessToken,
      refreshToken: refresh,
      expiresAt: Date.now() + result.ExpiresIn * 1000,
    };
  }

  async signIn(email: string, password: string): Promise<SignInResult> {
    const res = await this.call<InitiateAuthResponse>("InitiateAuth", {
      AuthFlow: "USER_PASSWORD_AUTH",
      ClientId: this.config.clientId,
      AuthParameters: { USERNAME: email.trim().toLowerCase(), PASSWORD: password },
    });
    if (res.AuthenticationResult) return { kind: "tokens", tokens: this.toTokens(res.AuthenticationResult) };
    if (res.ChallengeName === "NEW_PASSWORD_REQUIRED" && res.Session) {
      return { kind: "newPasswordRequired", session: res.Session };
    }
    throw new CognitoAuthError(res.ChallengeName ?? "UnsupportedChallenge", "Desteklenmeyen giriş adımı.");
  }

  /** Davetle gelen geçici şifrenin ilk girişte değiştirilmesi. */
  async completeNewPassword(email: string, newPassword: string, session: string): Promise<AuthTokens> {
    const res = await this.call<InitiateAuthResponse>("RespondToAuthChallenge", {
      ChallengeName: "NEW_PASSWORD_REQUIRED",
      ClientId: this.config.clientId,
      Session: session,
      ChallengeResponses: { USERNAME: email.trim().toLowerCase(), NEW_PASSWORD: newPassword },
    });
    if (!res.AuthenticationResult) throw new CognitoAuthError("ChallengeFailed", "Şifre güncellenemedi.");
    return this.toTokens(res.AuthenticationResult);
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const res = await this.call<InitiateAuthResponse>("InitiateAuth", {
      AuthFlow: "REFRESH_TOKEN_AUTH",
      ClientId: this.config.clientId,
      AuthParameters: { REFRESH_TOKEN: refreshToken },
    });
    if (!res.AuthenticationResult) throw new CognitoAuthError("RefreshFailed", "Oturum yenilenemedi.");
    return this.toTokens(res.AuthenticationResult, refreshToken);
  }
}
