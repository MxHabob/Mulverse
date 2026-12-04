<script lang="ts">
  import { goto } from '$app/navigation';
  import { onMount, setContext } from 'svelte';
  import { page } from '$app/state';
  import { createQuery } from '@tanstack/svelte-query';
  import type { LayoutProps } from './$types';
  import DashboardShell from '#lib/shell/dashboard-shell.svelte';
  import { createDashboardController } from '#lib/core/dashboard-controller.svelte.js';
  import { DASHBOARD_CONTEXT } from '#lib/core/dashboard-context.js';
  import { applicationInstancesQueryOptions } from '#lib/queries.js';
  import { resolveDashboardResource, resolveDashboardTitle } from '#lib/routes.js';
  import { m } from '#lib/paraglide/messages.js';

  let { children }: LayoutProps = $props();
  const controller = createDashboardController();
  setContext(DASHBOARD_CONTEXT, controller.context);

  const activePath = $derived(page.url.pathname);
  const applicationId = $derived(page.params.applicationId ?? '');
  const instanceId = $derived(page.params.instanceId ?? '');
  const applicationInstancesQuery = createQuery(() => ({
    ...applicationInstancesQueryOptions(applicationId),
    enabled: Boolean(applicationId && controller.state.authenticated),
  }));
  const instances = $derived(applicationInstancesQuery.data ?? []);
  const applicationName = $derived.by(() => {
    const name = controller.state.applications.find((application) => application.id === applicationId)?.name;
    return typeof name === 'string' && name ? name : applicationId || 'Application';
  });
  const resource = $derived(resolveDashboardResource(activePath, applicationId));
  const title = $derived.by(() => {
    controller.state.locale.current;
    if (activePath === '/company') return m.dashboard_company_teams();
    if (activePath === '/team') return m.dashboard_team_members();
    return resolveDashboardTitle(resource, applicationName);
  });
  const workspacePage = $derived(!applicationId);
  const showSearch = $derived(
    ![
      'applications',
      'app-overview',
      'settings',
      'not-found',
      'commerce',
      'commerce-supplier',
      'commerce-compare',
      'commerce-catalog',
      'commerce-pricing',
      'commerce-publish',
    ].includes(resource),
  );
  const showCreate = $derived(resource === 'applications' || (resource === 'customers' && !applicationId));
  const createKind = $derived(resource === 'customers' ? 'customers' : 'applications');

  function navigateToApplication(nextApplicationId: string): void {
    if (!nextApplicationId || nextApplicationId === applicationId) return;
    void goto(`/applications/${encodeURIComponent(nextApplicationId)}`);
  }

  function navigateToInstance(nextInstanceId: string): void {
    if (!applicationId || !nextInstanceId || nextInstanceId === instanceId) return;
    const base = `/applications/${encodeURIComponent(applicationId)}/instances/${encodeURIComponent(nextInstanceId)}`;
    const section = resource === 'app-overview' ? '' : `/${resource}`;
    const search = page.url.search;
    void goto(`${base}${section}${search}`);
  }

  $effect(() => {
    if (
      instanceId
      && applicationInstancesQuery.isSuccess
      && !instances.some((instance) => instance.id === instanceId)
    ) {
      void goto(`/applications/${encodeURIComponent(applicationId)}`, { replaceState: true });
    }
  });

  onMount(controller.mount);
</script>

<svelte:head>
  <title>{title} · Mulverse</title>
</svelte:head>

<DashboardShell
  state={controller.state}
  {activePath}
  {applicationId}
  {instanceId}
  {applicationName}
  applications={controller.state.applications}
  {instances}
  instanceLoadError={applicationInstancesQuery.isError}
  {workspacePage}
  {showSearch}
  {showCreate}
  {createKind}
  onApplicationChange={navigateToApplication}
  onInstanceChange={navigateToInstance}
>
  {@render children()}
</DashboardShell>
