import { ApiClient, CognitoAuthClient, decodeJwtPayload, type AuthTokens } from "@nutfeat/shared/client";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { config } from "./config";
import { createMockApi, type ApiLike } from "./mock-api";

const STORAGE_KEY = "nutfeat.web.session";
/** ID token süresi dolmadan bu kadar önce yenilenir. */
const REFRESH_MARGIN_MS = 60_000;

export interface SessionUser {
  email: string;
  name: string;
  role: string;
  tenantId: string | null;
}

type AuthState = { status: "signedOut" } | { status: "signedIn"; user: SessionUser };

export type SignInOutcome = { kind: "ok" } | { kind: "newPasswordRequired" } | { kind: "notDietitian" };

interface AuthContextValue {
  state: AuthState;
  api: ApiLike;
  signIn(email: string, password: string): Promise<SignInOutcome>;
  completeNewPassword(newPassword: string): Promise<SignInOutcome>;
  signOut(): void;
  /** Profil kaydedildikten sonra oturumdaki kullanıcı bilgisini (ör. görünen ad) anında günceller. */
  updateSessionUser(patch: Partial<Pick<SessionUser, "name">>): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Web paneline giriş yapabilen roller: diyetisyen paneli ve Super Admin paneli. */
export const PANEL_ROLES = ["DIETITIAN", "PLATFORM_ADMIN"] as const;

function userFromTokens(tokens: AuthTokens): SessionUser {
  const claims = decodeJwtPayload(tokens.idToken);
  const groups = claims["cognito:groups"];
  const superAdmin = Array.isArray(groups) && groups.includes("SUPER_ADMIN");
  return {
    email: String(claims.email ?? ""),
    name: String(claims.name ?? claims.email ?? ""),
    role: superAdmin ? "PLATFORM_ADMIN" : String(claims["custom:role"] ?? ""),
    tenantId: typeof claims["custom:tenantId"] === "string" ? claims["custom:tenantId"] : null,
  };
}

/**
 * Oturum sessionStorage'da tutulur (sekme kapanınca biter) — sağlık verisi içeren bir panel için
 * kalıcı localStorage yerine bilinçli tercih.
 */
function loadTokens(): AuthTokens | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthTokens) : null;
  } catch {
    return null;
  }
}

function saveTokens(tokens: AuthTokens | null) {
  try {
    if (tokens) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* depolama erişilemezse oturum bellekte kalır */
  }
}

const isPanelRole = (role: string) => (PANEL_ROLES as readonly string[]).includes(role);

const MOCK_USER: SessionUser = {
  email: "demo@nutfeat.app",
  name: "Dyt. Elif Aksoy",
  role: "DIETITIAN",
  tenantId: "demo",
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const cognito = useMemo(
    () => new CognitoAuthClient({ region: config.region, clientId: config.cognitoClientId }),
    [],
  );
  const tokensRef = useRef<AuthTokens | null>(config.useMock ? null : loadTokens());
  const pendingChallenge = useRef<{ email: string; session: string } | null>(null);

  const [state, setState] = useState<AuthState>(() => {
    if (config.useMock) return { status: "signedIn", user: MOCK_USER };
    const tokens = tokensRef.current;
    if (!tokens) return { status: "signedOut" };
    const user = userFromTokens(tokens);
    return isPanelRole(user.role) ? { status: "signedIn", user } : { status: "signedOut" };
  });

  const signOut = useCallback(() => {
    tokensRef.current = null;
    saveTokens(null);
    setState({ status: "signedOut" });
  }, []);

  const getToken = useCallback(async () => {
    const tokens = tokensRef.current;
    if (!tokens) return null;
    if (tokens.expiresAt - Date.now() > REFRESH_MARGIN_MS) return tokens.idToken;
    try {
      const refreshed = await cognito.refresh(tokens.refreshToken);
      tokensRef.current = refreshed;
      saveTokens(refreshed);
      return refreshed.idToken;
    } catch {
      signOut();
      return null;
    }
  }, [cognito, signOut]);

  const api = useMemo<ApiLike>(
    () =>
      config.useMock
        ? createMockApi()
        : new ApiClient({ baseUrl: config.apiBaseUrl, getToken, onUnauthorized: signOut }),
    [getToken, signOut],
  );

  const accept = useCallback((tokens: AuthTokens): SignInOutcome => {
    const user = userFromTokens(tokens);
    if (!isPanelRole(user.role)) return { kind: "notDietitian" };
    tokensRef.current = tokens;
    saveTokens(tokens);
    setState({ status: "signedIn", user });
    return { kind: "ok" };
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<SignInOutcome> => {
      const result = await cognito.signIn(email, password);
      if (result.kind === "newPasswordRequired") {
        pendingChallenge.current = { email, session: result.session };
        return { kind: "newPasswordRequired" };
      }
      return accept(result.tokens);
    },
    [cognito, accept],
  );

  const completeNewPassword = useCallback(
    async (newPassword: string): Promise<SignInOutcome> => {
      const challenge = pendingChallenge.current;
      if (!challenge) throw new Error("Oturum adımı bulunamadı, lütfen tekrar giriş yapın.");
      const tokens = await cognito.completeNewPassword(challenge.email, newPassword, challenge.session);
      pendingChallenge.current = null;
      return accept(tokens);
    },
    [cognito, accept],
  );

  const updateSessionUser = useCallback((patch: Partial<Pick<SessionUser, "name">>) => {
    setState((prev) => (prev.status === "signedIn" ? { ...prev, user: { ...prev.user, ...patch } } : prev));
  }, []);

  const value = useMemo(
    () => ({ state, api, signIn, completeNewPassword, signOut, updateSessionUser }),
    [state, api, signIn, completeNewPassword, signOut, updateSessionUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth, AuthProvider içinde kullanılmalı");
  return ctx;
}

export const useApi = () => useAuth().api;
