<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { onMount, setContext } from 'svelte';
  import { fade } from 'svelte/transition';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Toaster } from '@mulverse/ui/components/ui/toast';
  import { m } from '#lib/paraglide/messages.js';
  import { getLocale, getTextDirection, setLocale } from '#lib/paraglide/runtime.js';
  import { AlertCircle, CheckCircle2 } from '@lucide/svelte';
  import type { User } from '@mulverse/sdk';
  import type { LayoutProps } from './$types';
  import CreateDialog from '#lib/components/common/create-dialog.svelte';
  import Sidebar from '#lib/components/layout/sidebar.svelte';
  import Topbar from '#lib/components/layout/topbar.svelte';
  import { auth, clearSession, restoreSession } from '#lib/auth.js';
  import { checkPlatformConnection, fetchResource, type DashboardRecord } from '#lib/dashboard-api.js';
  import { DASHBOARD_CONTEXT, type CreateKind, type DashboardContext, type DashboardLocale } from '#lib/dashboard-context.js';
  import { resolveDashboardResource } from '#lib/routes.js';

  let { children }: LayoutProps = $props();
  const state = $state({
    searchQuery: '',
    applications: [] as DashboardRecord[],
    user: null as User | null,
    ready: false,
    createOpen: false,
    createKind: 'applications' as CreateKind,
    toastMessage: '',
    toastKind: 'success' as 'success' | 'error',
    syncing: false,
    darkTheme: false,
    locale: { current: 'en' as DashboardLocale },
    mobileNavOpen: false,
    dataVersion: 0,
  });
  let toastTimer: ReturnType<typeof setTimeout>;

  const dashboard: DashboardContext = {
    state,
    openCreate(kind = 'applications') {
      state.createKind = kind;
      state.createOpen = true;
    },
    closeCreate() {
      state.createOpen = false;
    },
    notify(message, kind = 'success') {
      state.toastMessage = message;
      state.toastKind = kind;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        state.toastMessage = '';
      }, 4200);
    },
    closeNav() {
      state.mobileNavOpen = false;
    },
    toggleTheme,
    toggleLocale,
    syncPlatform,
    logout,
  };

  setContext(DASHBOARD_CONTEXT, dashboard);

  const activePath = $derived(page.url.pathname);
  const applicationId = $derived(decodeURIComponent(activePath.match(/^\/applications\/([^/]+)/)?.[1] ?? ''));
  const application = $derived(state.applications.find((item) => item.id === applicationId));
  const applicationName = $derived(typeof application?.name === 'string' ? application.name : (applicationId || 'Application'));
  const resource = $derived(resolveDashboardResource(activePath, applicationId));
  const title = $derived.by(() => {
    state.locale.current;
    if (resource === 'app-overview') return applicationName;
    if (resource === 'applications') return m.dashboard_application_management();
    if (resource === 'customers') return m.dashboard_customers();
    if (resource === 'departments') return m.dashboard_departments();
    if (resource === 'employees' || resource === 'company') return m.dashboard_employees();
    if (resource === 'users') return m.dashboard_platform_users();
    if (resource === 'plans') return m.dashboard_plans();
    if (resource === 'licenses') return m.dashboard_licenses();
    if (resource === 'keys') return m.dashboard_application_keys();
    if (resource === 'releases') return m.dashboard_releases();
    if (resource === 'trials') return m.dashboard_trials();
    if (resource === 'audit') return m.dashboard_audit_log();
    if (resource === 'settings') return m.dashboard_settings();
    return m.dashboard_not_found();
  });
  const showCreate = $derived(resource === 'applications' || (resource === 'customers' && !applicationId));
  const createKind = $derived(resource === 'customers' ? 'customers' : 'applications');

  async function loadApplications(): Promise<boolean> {
    try {
      state.applications = await fetchResource('applications', '');
      return true;
    } catch (reason) {
      dashboard.notify(reason instanceof Error ? reason.message : 'Could not load applications.', 'error');
      return false;
    }
  }

  async function syncPlatform(): Promise<void> {
    state.syncing = true;
    try {
      await checkPlatformConnection();
      if (!await loadApplications()) throw new Error('Could not refresh application data.');
      dashboard.notify('Platform data synchronized.');
      state.dataVersion += 1;
    } catch (reason) {
      dashboard.notify(reason instanceof Error ? reason.message : 'Could not connect to platform services.', 'error');
    } finally {
      state.syncing = false;
    }
  }

  function toggleTheme(): void {
    state.darkTheme = !state.darkTheme;
    document.documentElement.classList.toggle('dark', state.darkTheme);
    document.documentElement.classList.toggle('light', !state.darkTheme);
    localStorage.setItem('mulverse-dashboard-theme', state.darkTheme ? 'dark' : 'light');
  }

  function toggleLocale(): void {
    const locale: DashboardLocale = state.locale.current === 'en' ? 'ar' : 'en';
    setLocale(locale, { reload: false });
    state.locale.current = locale;
    document.documentElement.lang = locale;
    document.documentElement.dir = getTextDirection(locale);
  }

  async function logout(): Promise<void> {
    clearSession();
    await goto('/login', { replace: true });
  }

  function handleCreated(name: string): void {
    dashboard.notify(m.dashboard_created_successfully({ name }));
    state.dataVersion += 1;
    void loadApplications();
  }

  $effect(() => {
    state.ready = $auth.ready;
    state.user = $auth.user;
    if ($auth.token) void loadApplications();
    else if ($auth.ready) void goto('/login', { replace: true });
  });

  onMount(() => {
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
    const onThemeChange = (event: MediaQueryListEvent) => {
      if (localStorage.getItem('mulverse-dashboard-theme')) return;
      state.darkTheme = event.matches;
      document.documentElement.classList.toggle('dark', event.matches);
      document.documentElement.classList.toggle('light', !event.matches);
    };
    systemTheme.addEventListener('change', onThemeChange);
    return () => {
      systemTheme.removeEventListener('change', onThemeChange);
      clearTimeout(toastTimer);
    };
  });
</script>

<svelte:head>
  <title>{title} · Mulverse</title>
</svelte:head>

{#if !state.ready || !$auth.token}
  <main class="grid min-h-screen place-items-center bg-background"><div class="flex w-[180px] flex-col gap-2.5" aria-label="Loading workspace"><span class="h-2.5 animate-pulse rounded bg-muted"></span><span class="h-2.5 w-3/4 animate-pulse rounded bg-muted"></span></div></main>
{:else}
  <div class="min-h-screen bg-background">
    <Sidebar
      {activePath}
      {applicationId}
      {applicationName}
      locale={state.locale.current}
      open={state.mobileNavOpen}
      onClose={dashboard.closeNav}
    />
    <div class="ms-[248px] flex min-h-screen min-w-0 flex-col max-[760px]:ms-0">
      <Topbar
        {title}
        userName={state.user?.first_name || state.user?.email || 'Account'}
        bind:searchQuery={state.searchQuery}
        syncing={state.syncing}
        darkTheme={state.darkTheme}
        locale={state.locale.current}
        {showCreate}
        onCreate={() => dashboard.openCreate(createKind)}
        onSync={dashboard.syncPlatform}
        onTheme={dashboard.toggleTheme}
        onLocale={dashboard.toggleLocale}
        onLogout={dashboard.logout}
        onMenu={() => state.mobileNavOpen = true}
      />
      <main class="min-h-0 flex-1 overflow-y-auto p-[23px_26px] max-[1100px]:p-[20px_18px] max-[760px]:p-[17px_12px]">
        <div class="mx-auto w-full max-w-[1160px]">
          {#key page.url.pathname}
            <div in:fade={{ duration: 100 }}>
              {@render children()}
            </div>
          {/key}
        </div>
      </main>
    </div>
    <CreateDialog
      open={state.createOpen}
      kind={state.createKind}
      locale={state.locale.current}
      onClose={dashboard.closeCreate}
      onCreated={handleCreated}
    />
  </div>
  <Toaster />
  {#if state.toastMessage}
    <div class={`fixed end-[18px] top-[14px] z-[120] flex max-w-[min(420px,calc(100vw-28px))] items-center gap-[9px] rounded-md border bg-card px-3 py-[10px] text-[11px] leading-[1.4] shadow-[var(--shadow-lg)] ${state.toastKind === 'error' ? 'border-destructive text-destructive' : 'border-border text-foreground'}`} role={state.toastKind === 'error' ? 'alert' : 'status'}>
      {#if state.toastKind === 'error'}<AlertCircle size={17} />{:else}<CheckCircle2 size={17} />{/if}
      <span>{state.toastMessage}</span>
      <Button variant="ghost" size="icon-xs" aria-label="Dismiss notification" onclick={() => state.toastMessage = ''}>×</Button>
    </div>
  {/if}
{/if}
