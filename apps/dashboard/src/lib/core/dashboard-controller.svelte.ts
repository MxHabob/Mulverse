import { goto } from '$app/navigation';
import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
import { fromStore } from 'svelte/store';
import { getLocale, getTextDirection, setLocale } from '#lib/paraglide/runtime.js';
import type { User } from '@mulverse/sdk';
import { auth, clearSession, restoreSession } from './auth';
import { syncFaviconTheme } from './brand-favicon';
import {
  applicationsQueryOptions,
  dashboardQueryKeys,
  platformConnectionMutationOptions,
  type DashboardRecord,
} from '../queries';
import { m } from '../paraglide/messages.js';
import { DASHBOARD_CONTEXT, type DashboardContext, type DashboardLocale } from './dashboard-context';

export function createDashboardController() {
  const authState = fromStore(auth);
  const state = $state({
    searchQuery: '',
    applications: [] as DashboardRecord[],
    user: null as User | null,
    authenticated: false,
    ready: false,
    createOpen: false,
    createKind: 'applications' as DashboardContext['state']['createKind'],
    toastMessage: '',
    toastKind: 'success' as DashboardContext['state']['toastKind'],
    syncing: false,
    darkTheme: false,
    locale: { current: 'en' as DashboardLocale },
  });
  const queryClient = useQueryClient();
  const applicationsQuery = createQuery(() => ({
    ...applicationsQueryOptions(),
    enabled: Boolean(authState.current.token),
  }));
  const connectionMutation = createMutation(() => platformConnectionMutationOptions());
  let toastTimer: ReturnType<typeof setTimeout>;

  function notify(message: string, kind: DashboardContext['state']['toastKind'] = 'success'): void {
    state.toastMessage = kind === 'error'
      && state.locale.current === 'ar'
      && /^[A-Za-z]/.test(message)
      ? m.dashboard_action_failed()
      : message;
    state.toastKind = kind;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      state.toastMessage = '';
    }, 4200);
  }

  function toggleTheme(): void {
    state.darkTheme = !state.darkTheme;
    document.documentElement.classList.toggle('dark', state.darkTheme);
    document.documentElement.classList.toggle('light', !state.darkTheme);
    localStorage.setItem('mulverse-dashboard-theme', state.darkTheme ? 'dark' : 'light');
    syncFaviconTheme(state.darkTheme);
  }

  function toggleLocale(): void {
    const locale: DashboardLocale = state.locale.current === 'en' ? 'ar' : 'en';
    setLocale(locale, { reload: false });
    state.locale.current = locale;
    document.documentElement.lang = locale;
    document.documentElement.dir = getTextDirection(locale);
  }

  async function syncPlatform(): Promise<void> {
    state.syncing = true;
    try {
      await connectionMutation.mutateAsync();
      await queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all });
      if (applicationsQuery.isError) throw applicationsQuery.error;
      state.applications = applicationsQuery.data ?? [];
      notify(m.dashboard_sync_success());
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : m.dashboard_sync_error(), 'error');
    } finally {
      state.syncing = false;
    }
  }

  async function logout(): Promise<void> {
    await clearSession();
    await goto('/login', { replace: true });
  }

  const context: DashboardContext = {
    state,
    openCreate(kind = 'applications') {
      state.createKind = kind;
      state.createOpen = true;
    },
    closeCreate() {
      state.createOpen = false;
    },
    notify,
    toggleTheme,
    toggleLocale,
    syncPlatform,
    logout,
  };

  $effect(() => {
    state.ready = authState.current.ready;
    state.user = authState.current.user;
    state.authenticated = Boolean(authState.current.token);
    const applications = applicationsQuery.data;
    if (applications) state.applications = applications;
    if (!authState.current.token && authState.current.ready) void goto('/login', { replace: true });
  });

  function mount(): () => void {
    restoreSession();
    const locale = getLocale() as DashboardLocale;
    state.locale.current = locale;
    document.documentElement.lang = locale;
    document.documentElement.dir = getTextDirection(locale);

    const storedTheme = localStorage.getItem('mulverse-dashboard-theme');
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
    state.darkTheme = storedTheme === 'dark' || (storedTheme !== 'light' && systemTheme.matches);
    document.documentElement.classList.toggle('dark', state.darkTheme);
    document.documentElement.classList.toggle('light', !state.darkTheme);
    syncFaviconTheme(state.darkTheme);

    const onThemeChange = (event: MediaQueryListEvent) => {
      if (localStorage.getItem('mulverse-dashboard-theme')) return;
      state.darkTheme = event.matches;
      document.documentElement.classList.toggle('dark', event.matches);
      document.documentElement.classList.toggle('light', !event.matches);
      syncFaviconTheme(event.matches);
    };
    systemTheme.addEventListener('change', onThemeChange);

    return () => {
      systemTheme.removeEventListener('change', onThemeChange);
      clearTimeout(toastTimer);
    };
  }

  return { state, context, mount };
}
