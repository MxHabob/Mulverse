<script lang="ts">
  import type { Snippet } from 'svelte';
  import { fade } from 'svelte/transition';
  import { AlertCircle, CheckCircle2 } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent } from '@mulverse/ui/components/ui/card';
  import { Toaster } from '@mulverse/ui/components/ui/toast';
  import CreateEntitySheet from '#lib/features/entities/create-entity-sheet.svelte';
  import Topbar from '#lib/shell/topbar.svelte';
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
    workspacePage,
    showSearch,
    showCreate,
    createKind,
    onApplicationChange,
    onInstanceChange,
  }: Props = $props();
  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
</script>

{#if !state.ready || !state.authenticated}
  <main class="grid min-h-screen place-items-center bg-background" aria-label={m.dashboard_workspace()}>
    <div class="flex w-[180px] flex-col gap-2.5">
      <span class="h-2.5 animate-pulse rounded bg-muted"></span>
      <span class="h-2.5 w-3/4 animate-pulse rounded bg-muted"></span>
    </div>
  </main>
{:else}
  <div class="min-h-screen bg-background">
    <div class="sticky top-0 z-30 bg-background">
      <Topbar
        {applications}
        {applicationId}
        {instances}
        {instanceId}
        {instanceLoadError}
        rootPage={workspacePage}
        {showSearch}
        userName={state.user?.first_name || state.user?.email || m.dashboard_account()}
        bind:searchQuery={state.searchQuery}
        syncing={state.syncing}
        darkTheme={state.darkTheme}
        locale={state.locale.current}
        showCreate={showCreate && !workspacePage}
        onCreate={() => dashboard.openCreate(createKind)}
        {onApplicationChange}
        {onInstanceChange}
        onSync={dashboard.syncPlatform}
        onTheme={dashboard.toggleTheme}
        onLocale={dashboard.toggleLocale}
        onLogout={dashboard.logout}
      />
      <DashboardNavigation
        {activePath}
        {applicationId}
        {instanceId}
        {applicationName}
        locale={state.locale.current}
      />
    </div>

    <main class="mx-auto min-h-[calc(100dvh-104px)] w-full max-w-[1300px] px-6 pb-12 pt-8 max-[811px]:px-4 max-[811px]:pb-8 max-[811px]:pt-6">
      {#key activePath}
        <div in:fade={{ duration: 100 }}>
          {@render children()}
        </div>
      {/key}
    </main>

    <CreateEntitySheet
      bind:open={state.createOpen}
      kind={state.createKind}
      locale={state.locale.current}
      onClose={dashboard.closeCreate}
      onCreated={(name) => dashboard.notify(m.dashboard_created_successfully({ name }))}
    />
  </div>

  <Toaster />
  {#if state.toastMessage}
    <Card class={`fixed end-[18px] top-[14px] z-[120] max-w-[min(420px,calc(100vw-28px))] gap-0 border bg-card px-3 py-[10px] text-[11px] leading-[1.4] shadow-[var(--shadow-lg)] ${state.toastKind === 'error' ? 'border-destructive text-destructive' : 'border-border text-foreground'}`} role={state.toastKind === 'error' ? 'alert' : 'status'}>
      <CardContent class="flex items-center gap-[9px] p-0">
        {#if state.toastKind === 'error'}<AlertCircle size={17} />{:else}<CheckCircle2 size={17} />{/if}
        <span>{state.toastMessage}</span>
        <Button variant="ghost" size="icon-xs" aria-label={m.dashboard_close_dialog()} onclick={() => state.toastMessage = ''}>×</Button>
      </CardContent>
    </Card>
  {/if}
{/if}
