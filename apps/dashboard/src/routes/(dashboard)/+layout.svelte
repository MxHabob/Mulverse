<script lang="ts">
  import { onMount, setContext } from 'svelte';
  import { page } from '$app/state';
  import type { LayoutProps } from './$types';
  import DashboardShell from '#lib/components/layout/dashboard-shell.svelte';
  import { createDashboardController } from '#lib/dashboard-controller.svelte.js';
  import { DASHBOARD_CONTEXT } from '#lib/dashboard-context.js';
  import { resolveDashboardResource, resolveDashboardTitle } from '#lib/routes.js';

  let { children }: LayoutProps = $props();
  const controller = createDashboardController();
  setContext(DASHBOARD_CONTEXT, controller.context);

  const activePath = $derived(page.url.pathname);
  const applicationId = $derived(page.params.applicationId ?? '');
  const applicationName = $derived.by(() => {
    const name = controller.state.applications.find((application) => application.id === applicationId)?.name;
    return typeof name === 'string' && name ? name : applicationId || 'Application';
  });
  const resource = $derived(resolveDashboardResource(activePath, applicationId));
  const title = $derived.by(() => {
    controller.state.locale.current;
    return resolveDashboardTitle(resource, applicationName);
  });
  const rootPage = $derived(activePath === '/');
  const showSearch = $derived(!['applications', 'app-overview', 'settings', 'not-found'].includes(resource));
  const showCreate = $derived(resource === 'applications' || (resource === 'customers' && !applicationId));
  const createKind = $derived(resource === 'customers' ? 'customers' : 'applications');

  onMount(controller.mount);
</script>

<svelte:head>
  <title>{title} · Mulverse</title>
</svelte:head>

<DashboardShell
  state={controller.state}
  {activePath}
  {applicationId}
  {applicationName}
  {title}
  {rootPage}
  {showSearch}
  {showCreate}
  {createKind}
>
  {@render children()}
</DashboardShell>
