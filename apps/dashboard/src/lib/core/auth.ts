import { writable } from 'svelte/store';
import type { User } from '@mulverse/sdk';
import { client } from '../api';

type AuthState = {
  user: User | null;
  token: string | null;
  ready: boolean;
};

export const auth = writable<AuthState>({ user: null, token: null, ready: false });

export function restoreSession(): void {
  if (typeof localStorage === 'undefined') return;
  const stored = localStorage.getItem('mulverse_auth_store');
  if (!stored) {
    auth.set({ user: null, token: null, ready: true });
    return;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    localStorage.removeItem('mulverse_auth_store');
    auth.set({ user: null, token: null, ready: true });
    return;
  }

  if (typeof parsed !== 'object' || parsed === null) {
    auth.set({ user: null, token: null, ready: true });
    return;
  }
  const record = parsed as Record<string, unknown>;
  const state = typeof record.state === 'object' && record.state !== null
    ? record.state as Record<string, unknown>
    : record;
  const token = typeof state.token === 'string' ? state.token : null;
  const user = typeof state.user === 'object' && state.user !== null ? state.user as User : null;
  if (token) client.setConfig({ headers: { Authorization: `Bearer ${token}` } });
  auth.set({ user, token, ready: true });
}

export function setSession(user: User, token: string): void {
  client.setConfig({ headers: { Authorization: `Bearer ${token}` } });
  auth.set({ user, token, ready: true });
  localStorage.setItem('mulverse_auth_store', JSON.stringify({
    state: { user, token, isAuthenticated: true },
    version: 0,
  }));
}

export function clearSession(): void {
  client.setConfig({ headers: {} });
  auth.set({ user: null, token: null, ready: true });
  localStorage.removeItem('mulverse_auth_store');
}
