import { ApiClient, CognitoAuthClient, decodeJwtPayload, type AuthTokens } from "@nutfeat/shared/client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { config } from "./config";
import { sessionUserFromClaims, type SessionUser } from "./role";
import { loadSession, saveSession } from "./session-store";

const REFRESH_MARGIN_MS = 60_000;

/** Oturumdaki kullanıcı: danışan (`clientId` dolu) veya diyetisyen (Klinik Modu, `clientId` boş). */
export type { SessionUser };
/** @deprecated Geriye dönük ad; `SessionUser` kullanın. */
export type ClientUser = SessionUser;

type AuthState = { status: "loading" } | { status: "signedOut" } | { status: "signedIn"; user: SessionUser };

/** `unsupportedRole`: mobil uygulamada desteklenmeyen rol (ör. platform yöneticisi). */
export type SignInOutcome = "ok" | "newPasswordRequired" | "unsupportedRole";

interface AuthContextValue {
  state: AuthState;
  api: ApiClient;
  signIn(email: string, password: string): Promise<SignInOutcome>;
  completeNewPassword(newPassword: string): Promise<SignInOutcome>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sessionUser(tokens: AuthTokens): SessionUser | null {
  return sessionUserFromClaims(decodeJwtPayload(tokens.idToken) as Record<string, unknown>);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const cognito = useMemo(
    () => new CognitoAuthClient({ region: config.region, clientId: config.cognitoClientId }),
    [],
  );
  const tokensRef = useRef<AuthTokens | null>(null);
  const challenge = useRef<{ email: string; session: string } | null>(null);
  const [state, setState] = useState<AuthState>({ status: "loading" });

  useEffect(() => {
    void loadSession().then((tokens) => {
      const user = tokens ? sessionUser(tokens) : null;
      tokensRef.current = user ? tokens : null;
      setState(user ? { status: "signedIn", user } : { status: "signedOut" });
    });
  }, []);

  const signOut = useCallback(async () => {
    tokensRef.current = null;
    await saveSession(null);
    setState({ status: "signedOut" });
  }, []);

  const getToken = useCallback(async () => {
    const tokens = tokensRef.current;
    if (!tokens) return null;
    if (tokens.expiresAt - Date.now() > REFRESH_MARGIN_MS) return tokens.idToken;
    try {
      const refreshed = await cognito.refresh(tokens.refreshToken);
      tokensRef.current = refreshed;
      await saveSession(refreshed);
      return refreshed.idToken;
    } catch {
      await signOut();
      return null;
    }
  }, [cognito, signOut]);

  const api = useMemo(
    () => new ApiClient({ baseUrl: config.apiBaseUrl, getToken, onUnauthorized: () => void signOut() }),
    [getToken, signOut],
  );

  const accept = useCallback(async (tokens: AuthTokens): Promise<SignInOutcome> => {
    const user = sessionUser(tokens);
    if (!user) return "unsupportedRole";
    tokensRef.current = tokens;
    await saveSession(tokens);
    setState({ status: "signedIn", user });
    return "ok";
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const res = await cognito.signIn(email, password);
      if (res.kind === "newPasswordRequired") {
        challenge.current = { email, session: res.session };
        return "newPasswordRequired" as const;
      }
      return accept(res.tokens);
    },
    [cognito, accept],
  );

  const completeNewPassword = useCallback(
    async (newPassword: string) => {
      const c = challenge.current;
      if (!c) throw new Error("Oturum adımı bulunamadı, lütfen tekrar giriş yapın.");
      const tokens = await cognito.completeNewPassword(c.email, newPassword, c.session);
      challenge.current = null;
      return accept(tokens);
    },
    [cognito, accept],
  );

  const value = useMemo(
    () => ({ state, api, signIn, completeNewPassword, signOut }),
    [state, api, signIn, completeNewPassword, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth, AuthProvider içinde kullanılmalı");
  return ctx;
}
