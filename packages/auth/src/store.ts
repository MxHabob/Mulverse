import { writable, get, type Readable } from "svelte/store";
import {
  client,
  disableMfa,
  getCurrentUser,
  googleOauthCallback,
  googleOauthUrl,
  listMySessions,
  loginUser,
  logoutUser,
  revokeMySession,
  setupMfa,
  updateCurrentUser,
  verifyMfaChallenge,
  verifyMfaSetup,
  type LoginResponse,
  type MfaSetupResponse,
  type UpdateUserRequest,
  type User,
  type UserSession,
} from "@mulverse/sdk";

export type AuthState = {
  user: User | null;
  token: string | null;
  ready: boolean;
};

export type AuthLoginResult =
  | { status: "authenticated"; user: User; token: string; expiresAt: string }
  | { status: "mfa_required"; challengeToken: string; user: User };

export type AuthStoreOptions = {
  storageKey?: string;
  baseUrl?: string;
  onError?: (err: unknown) => string;
};

const DEFAULT_STORAGE_KEY = "mulverse_auth_store";

function defaultExtractError(
  err: unknown,
  fallback = "Authentication request failed.",
): string {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message;
  if (typeof err === "object") {
    const rec = err as Record<string, unknown>;
    if (rec.error && typeof rec.error === "object" && rec.error !== null) {
      const nested = rec.error as Record<string, unknown>;
      if (typeof nested.message === "string" && nested.message.trim())
        return nested.message;
    }
    if (typeof rec.error === "string" && rec.error.trim()) return rec.error;
    if (typeof rec.message === "string" && rec.message.trim())
      return rec.message;
  }
  return fallback;
}

export interface MulverseAuth extends Readable<AuthState> {
  restore: (validateRemote?: boolean) => Promise<void>;
  setSession: (user: User, token: string) => void;
  updateUser: (user: User) => void;
  clearSession: () => void;
  login: (email: string, password: string) => Promise<AuthLoginResult>;
  verifyMfaChallenge: (
    challengeToken: string,
    code: string,
  ) => Promise<AuthLoginResult>;
  getGoogleOAuthUrl: (
    redirectUri?: string,
  ) => Promise<{ configured: boolean; authorizeUrl: string | null }>;
  completeGoogleOAuth: (
    code: string,
    state?: string | null,
    redirectUri?: string,
  ) => Promise<AuthLoginResult>;
  logout: () => Promise<void>;
  setupMfa: () => Promise<MfaSetupResponse>;
  verifyMfaSetup: (code: string) => Promise<User>;
  disableMfa: (code: string) => Promise<User>;
  listSessions: () => Promise<UserSession[]>;
  revokeSession: (sessionId: string) => Promise<void>;
  updateProfile: (input: UpdateUserRequest) => Promise<User>;
}

export function createAuthStore(options: AuthStoreOptions = {}): MulverseAuth {
  const storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY;
  const extract = options.onError ?? defaultExtractError;
  if (options.baseUrl) {
    client.setConfig({ baseUrl: options.baseUrl.replace(/\/+$/, "") });
  }

  const store = writable<AuthState>({ user: null, token: null, ready: false });

  function persist(user: User, token: string): void {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        state: { user, token, isAuthenticated: true },
        version: 0,
      }),
    );
  }

  function applyToken(token: string | null): void {
    client.setConfig({
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  }

  function setSession(user: User, token: string): void {
    applyToken(token);
    store.set({ user, token, ready: true });
    persist(user, token);
  }

  function updateUser(user: User): void {
    const current = get(store);
    store.set({ ...current, user });
    if (current.token) persist(user, current.token);
  }

  function clearSession(): void {
    applyToken(null);
    store.set({ user: null, token: null, ready: true });
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(storageKey);
    }
  }

  async function restore(validateRemote = true): Promise<void> {
    if (typeof localStorage === "undefined") {
      store.set({ user: null, token: null, ready: true });
      return;
    }
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      store.set({ user: null, token: null, ready: true });
      return;
    }
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const inner = (
        typeof parsed.state === "object" && parsed.state !== null
          ? parsed.state
          : parsed
      ) as Record<string, unknown>;
      const token = typeof inner.token === "string" ? inner.token : null;
      const user =
        typeof inner.user === "object" && inner.user !== null
          ? (inner.user as User)
          : null;
      if (!token) {
        clearSession();
        return;
      }
      applyToken(token);
      store.set({ user, token, ready: true });

      if (validateRemote) {
        const res = await getCurrentUser();
        if (res.data) {
          updateUser(res.data);
        } else if (res.response?.status === 401) {
          clearSession();
        }
      }
    } catch {
      clearSession();
    }
  }

  function handleLoginResponse(data: LoginResponse): AuthLoginResult {
    if (data.mfa_required && data.mfa_challenge_token) {
      return {
        status: "mfa_required",
        challengeToken: data.mfa_challenge_token,
        user: data.user,
      };
    }
    setSession(data.user, data.session_token);
    return {
      status: "authenticated",
      user: data.user,
      token: data.session_token,
      expiresAt: data.expires_at,
    };
  }

  async function login(
    email: string,
    password: string,
  ): Promise<AuthLoginResult> {
    const res = await loginUser({ body: { email, password } });
    if (res.error || !res.data) throw new Error(extract(res.error));
    return handleLoginResponse(res.data);
  }

  async function verifyChallenge(
    challengeToken: string,
    code: string,
  ): Promise<AuthLoginResult> {
    const res = await verifyMfaChallenge({
      body: { challenge_token: challengeToken, code: code.trim() },
    });
    if (res.error || !res.data) throw new Error(extract(res.error));
    return handleLoginResponse(res.data);
  }

  async function getGoogleUrl(redirectUri?: string) {
    const res = await googleOauthUrl({
      query: redirectUri ? { redirect_uri: redirectUri } : undefined,
    });
    if (res.error || !res.data)
      return { configured: false, authorizeUrl: null };
    return {
      configured: res.data.configured,
      authorizeUrl: res.data.authorize_url ?? null,
    };
  }

  async function completeGoogleOAuth(
    code: string,
    state?: string | null,
    redirectUri?: string,
  ): Promise<AuthLoginResult> {
    const res = await googleOauthCallback({
      body: {
        code,
        state: state ?? undefined,
        redirect_uri: redirectUri,
      },
    });
    if (res.error || !res.data) throw new Error(extract(res.error));
    return handleLoginResponse(res.data);
  }

  async function logout(): Promise<void> {
    try {
      if (get(store).token) {
        await logoutUser();
      }
    } catch {
      // Always clear local session even if server call fails
    } finally {
      clearSession();
    }
  }

  async function setupMfaSecret(): Promise<MfaSetupResponse> {
    const res = await setupMfa();
    if (res.error || !res.data) throw new Error(extract(res.error));
    return res.data;
  }

  async function verifyMfa(code: string): Promise<User> {
    const res = await verifyMfaSetup({ body: { code: code.trim() } });
    if (res.error || !res.data) throw new Error(extract(res.error));
    updateUser(res.data);
    return res.data;
  }

  async function disableMfaForUser(code: string): Promise<User> {
    const res = await disableMfa({ body: { code: code.trim() } });
    if (res.error || !res.data) throw new Error(extract(res.error));
    updateUser(res.data);
    return res.data;
  }

  async function listSessions(): Promise<UserSession[]> {
    const res = await listMySessions();
    if (res.error || !res.data) throw new Error(extract(res.error));
    return res.data;
  }

  async function revokeSession(sessionId: string): Promise<void> {
    const res = await revokeMySession({ path: { id: sessionId } });
    if (res.error) throw new Error(extract(res.error));
  }

  async function updateProfile(input: UpdateUserRequest): Promise<User> {
    const res = await updateCurrentUser({ body: input });
    if (res.error || !res.data) throw new Error(extract(res.error));
    updateUser(res.data);
    return res.data;
  }

  return {
    subscribe: store.subscribe,
    restore,
    setSession,
    updateUser,
    clearSession,
    login,
    verifyMfaChallenge: verifyChallenge,
    getGoogleOAuthUrl: getGoogleUrl,
    completeGoogleOAuth,
    logout,
    setupMfa: setupMfaSecret,
    verifyMfaSetup: verifyMfa,
    disableMfa: disableMfaForUser,
    listSessions,
    revokeSession,
    updateProfile,
  };
}
