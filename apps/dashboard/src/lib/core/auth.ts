import { createAuthStore, type AuthState } from '@mulverse/auth';
import type { User } from '@mulverse/sdk';
import { extractErrorMessage } from '../api';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || 'https://api.mulverse.com').replace(
  /\/+$/,
  '',
);

export const auth = createAuthStore({
  baseUrl: apiBaseUrl,
  onError: (err) => extractErrorMessage(err),
});

export type { AuthState };

export function restoreSession(): void {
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
