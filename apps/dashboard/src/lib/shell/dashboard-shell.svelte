<script lang="ts">
  import type { Snippet } from 'svelte';
  import { fade } from 'svelte/transition';
  import { AlertCircle, CheckCircle2, Languages, Moon, RefreshCw, Sun } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent } from '@mulverse/ui/components/ui/card';
  import { Toaster } from '@mulverse/ui/components/ui/toast';
  import MulverseBrand from '#lib/components/mulverse-brand.svelte';
  import MulverseLoader from '#lib/components/mulverse-loader.svelte';
  import CreateEntitySheet from '#lib/features/entities/create-entity-sheet.svelte';
  import DashboardNavigation from '#lib/shell/dashboard-navigation.svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { DASHBOARD_CONTEXT, type DashboardContext, type DashboardState } from '#lib/core/dashboard-context.js';
  import type { ApplicationInstance, DashboardRecord } from '#lib/queries.js';
  import { getContext } from 'svelte';

  type Props = {
    children: Snippet;
    state: DashboardState;
    activePath: string;
    applicationId: string;
    instanceId: string;
    applicationName: string;
    applications: DashboardRecord[];
    instances: ApplicationInstance[];
    instanceLoadError?: boolean;
    workspacePage: boolean;
    showSearch: boolean;
    showCreate: boolean;
    createKind: DashboardState['createKind'];
    onApplicationChange: (applicationId: string) => void;
    onInstanceChange: (instanceId: string) => void;
  };

  let {
    children,
    state,
    activePath,
    applicationId,
    instanceId,
    applicationName,
    applications,
    instances,
    instanceLoadError = false,
    workspacePage: _workspacePage,
    showSearch,
    showCreate,
    createKind,
    onApplicationChange,
    onInstanceChange,
  }: Props = $props();
  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const locale = $derived(state.locale.current);

  function tr(fn: () => string): string {
    void locale;
    return fn();
  }
</script>

{#if !state.ready || !state.authenticated}
  <main class="grid min-h-screen place-items-center bg-transparent px-4" aria-label={tr(m.dashboard_workspace)}>
    <MulverseLoader variant="page" size="md" showWordmark />
  </main>
{:else}
  <div class="flex min-h-screen w-full min-w-0 flex-col bg-transparent lg:flex-row">
    <DashboardNavigation
      {activePath}
      {applicationId}
      {instanceId}
      {applicationName}
      {applications}
      {instances}
      {instanceLoadError}
      locale={state.locale.current}
      userName={state.user?.display_name || state.user?.first_name || state.user?.email || tr(m.dashboard_account)}
      {showSearch}
      {showCreate}
      bind:searchQuery={state.searchQuery}
      syncing={state.syncing}
      darkTheme={state.darkTheme}
      {onApplicationChange}
      {onInstanceChange}
      onCreate={() => dashboard.openCreate(createKind)}
      onSync={dashboard.syncPlatform}
      onTheme={dashboard.toggleTheme}
      onLocale={dashboard.toggleLocale}
      onLogout={dashboard.logout}
    />

    <main class="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-3 py-4 sm:px-6">
      <!-- Desktop Floating Frosted Glass Utility Bar (mobile header handles theme/locale/sync on < 1024px) -->
      <div class="dash-glass-panel sticky top-3 z-20 mb-5 hidden flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2 lg:flex">
        <div class="flex min-w-0 items-center gap-2.5 text-xs">
          <MulverseBrand variant="symbol" size="xs" class="shrink-0" />
          <span class="inline-flex size-1.5 shrink-0 rounded-full bg-[var(--store-verified)]" aria-hidden="true"></span>
          <span class="truncate font-semibold tracking-tight text-foreground">{tr(m.dashboard_application_name)}</span>
          <span class="text-muted-foreground">·</span>
          <span class="truncate font-mono text-[11px] text-muted-foreground" dir="ltr">{activePath}</span>
        </div>

        <div class="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            class="dash-glass-pill inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11.5px] font-medium text-foreground disabled:opacity-50"
            disabled={state.syncing}
            onclick={dashboard.syncPlatform}
            title={tr(m.dashboard_sync_platform_data)}
          >
            <RefreshCw size={12.5} class={state.syncing ? 'animate-spin' : ''} />
            <span>{tr(m.dashboard_sync_platform_data)}</span>
          </button>

          <button
            type="button"
            class="dash-glass-pill inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11.5px] font-medium text-foreground"
            onclick={dashboard.toggleLocale}
          >
            <Languages size={12.5} />
            <span>{state.locale.current === 'en' ? 'العربية' : 'EN'}</span>
          </button>

          <button
            type="button"
            class="dash-glass-pill inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-foreground"
            onclick={dashboard.toggleTheme}
            aria-label={state.darkTheme ? tr(m.dashboard_switch_to_light) : tr(m.dashboard_switch_to_dark)}
            title={state.darkTheme ? tr(m.dashboard_switch_to_light) : tr(m.dashboard_switch_to_dark)}
          >
            {#if state.darkTheme}<Sun size={13.5} />{:else}<Moon size={13.5} />{/if}
          </button>
        </div>
      </div>

      {#key activePath}
        <div class="min-w-0" in:fade={{ duration: 100 }}>
          {@render children()}
        </div>
      {/key}
    </main>

    <CreateEntitySheet
      bind:open={state.createOpen}
      kind={state.createKind}
      locale={state.locale.current}
      onClose={dashboard.closeCreate}
      onCreated={(name) => {
        void locale;
        dashboard.notify(m.dashboard_created_successfully({ name }));
      }}
    />
  </div>

  <Toaster />
  {#if state.toastMessage}
    <Card class={`fixed end-[18px] top-[14px] z-[var(--z-index-toast)] max-w-[min(420px,calc(100vw-28px))] gap-0 border bg-card px-3 py-2.5 text-xs leading-snug shadow-[var(--shadow-lg)] ${state.toastKind === 'error' ? 'border-destructive text-destructive' : 'border-border text-foreground'}`} role={state.toastKind === 'error' ? 'alert' : 'status'}>
      <CardContent class="flex items-center gap-[9px] p-0">
        {#if state.toastKind === 'error'}<AlertCircle size={17} />{:else}<CheckCircle2 size={17} />{/if}
        <span>{state.toastMessage}</span>
        <Button variant="ghost" size="icon-xs" aria-label={tr(m.dashboard_close_dialog)} onclick={() => { state.toastMessage = ''; }}>×</Button>
      </CardContent>
    </Card>
  {/if}
{/if}
