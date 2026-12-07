import { createAuthStore, type AuthState } from "@mulverse/auth";
import type { User } from "@mulverse/sdk";
import { extractErrorMessage } from "../api";
import { isLocalCommerceMode, localApiBaseUrl } from "../local-mode.js";

const apiBaseUrl = localApiBaseUrl;

const LOCAL_OPERATOR_USER: User = {
  id: "local-operator",
  email: "operator@mulverse.local",
  display_name: "Mulverse Operator (Local)",
  first_name: "Mulverse",
  last_name: "Operator",
  email_verified: true,
  locale: "ar",
  timezone: "Asia/Aden",
  status: "active",
  mfa_enabled: false,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
};

export const auth = createAuthStore({
  baseUrl: apiBaseUrl,
  onError: (err) => extractErrorMessage(err),
});

export type { AuthState };

export function restoreSession(): void {
  if (isLocalCommerceMode) {
    auth.setSession(LOCAL_OPERATOR_USER, "local-commerce-session");
    return;
  }
  void auth.restore(true);
}

export function setSession(user: User, token: string): void {
  auth.setSession(user, token);
}

export function updateSessionUser(user: User): void {
  auth.updateUser(user);
}

export async function clearSession(): Promise<void> {
  await auth.logout();
}
