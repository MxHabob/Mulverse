<script lang="ts">
import type { Snippet } from "svelte";
import { fade } from "svelte/transition";
import { AlertCircle, CheckCircle2 } from "@lucide/svelte";
import { Button } from "@mulverse/ui/components/ui/button";
import { Card, CardContent } from "@mulverse/ui/components/ui/card";
import { Toaster } from "@mulverse/ui/components/ui/toast";
import CreateEntitySheet from "#lib/features/entities/create-entity-sheet.svelte";
import DashboardHeader from "#lib/shell/dashboard-header.svelte";
import DashboardNavigation from "#lib/shell/dashboard-navigation.svelte";
import { m } from "#lib/paraglide/messages.js";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
  type DashboardState,
} from "#lib/core/dashboard-context.js";
import type { ApplicationInstance, DashboardRecord } from "#lib/queries.js";
import { getContext } from "svelte";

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
  createKind: DashboardState["createKind"];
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
const isEditorFullscreen = $derived(
  activePath.startsWith("/editor/") || activePath.startsWith("/editorial/"),
);
</script>

{#if !state.ready || !state.authenticated}
  <main class="min-h-screen bg-background" aria-label={m.dashboard_workspace()}></main>
{:else}
    <div class="flex min-h-screen flex-col bg-background">
      {#if !isEditorFullscreen}
        <DashboardHeader
          {applicationId}
          {instanceId}
          {applicationName}
          {applications}
          {instances}
          {instanceLoadError}
          locale={state.locale.current}
          userName={state.user?.display_name || state.user?.first_name || state.user?.email || m.dashboard_account()}
          {showSearch}
          bind:searchQuery={state.searchQuery}
          syncing={state.syncing}
          darkTheme={state.darkTheme}
          {onApplicationChange}
          {onInstanceChange}
          onSync={dashboard.syncPlatform}
          onTheme={dashboard.toggleTheme}
          onLocale={dashboard.toggleLocale}
          onLogout={dashboard.logout}
        />
      {/if}

      <div class="flex min-h-0 flex-1 max-[900px]:flex-col">
        {#if !isEditorFullscreen}
          <DashboardNavigation
            {activePath}
            {applicationId}
            {instanceId}
            {applicationName}
            locale={state.locale.current}
          />
        {/if}

        <main
          class={isEditorFullscreen
            ? "flex h-dvh min-w-0 flex-1 flex-col overflow-hidden"
            : "flex w-full min-w-0 flex-1 flex-col px-4 py-4 sm:px-6 sm:py-5"}
        >
      {#key activePath}
        <div
          class="flex min-h-0 flex-1 flex-col"
          in:fade={{ duration: 100 }}
        >
          {@render children()}
        </div>
      {/key}
    </main>

      </div>
    </div>

    <CreateEntitySheet
      bind:open={state.createOpen}
      kind={state.createKind}
      locale={state.locale.current}
      onClose={dashboard.closeCreate}
      onCreated={(name) => dashboard.notify(m.dashboard_created_successfully({ name }))}
    />

  <Toaster />
  {#if state.toastMessage}
    <Card class={`fixed end-[18px] top-[14px] z-[var(--z-index-toast)] max-w-[min(420px,calc(100vw-28px))] gap-0 border bg-card px-3 py-2.5 text-xs leading-snug shadow-[var(--shadow-lg)] ${state.toastKind === 'error' ? 'border-destructive text-destructive' : 'border-border text-foreground'}`} role={state.toastKind === 'error' ? 'alert' : 'status'}>
      <CardContent class="flex items-center gap-[9px] p-0">
        {#if state.toastKind === 'error'}<AlertCircle size={17} />{:else}<CheckCircle2 size={17} />{/if}
        <span>{state.toastMessage}</span>
        <Button variant="ghost" size="icon-xs" aria-label={m.dashboard_close_dialog()} onclick={() => dashboard.notify('')}>×</Button>
      </CardContent>
    </Card>
  {/if}
{/if}
