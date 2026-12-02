<script lang="ts">
  import { page } from '$app/state';
  import { createQuery } from '@tanstack/svelte-query';
  import { ArrowLeft } from '@lucide/svelte';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { m } from '#lib/paraglide/messages.js';
  import { translateStatus } from '#lib/localization.js';
  import { getContext } from 'svelte';
  import { applicationOverviewQueryOptions } from '#lib/queries.js';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import ApplicationMetricsGrid from '#lib/features/applications/application-metrics-grid.svelte';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const applicationId = $derived(page.params.applicationId ?? '');
  const instanceId = $derived(page.params.instanceId ?? '');
  const overviewQuery = createQuery(() => applicationOverviewQueryOptions(applicationId, instanceId));
  const copy = $derived.by(() => {
    dashboard.state.locale.current;
    return {
      application: m.dashboard_application(),
      applicationOverview: m.dashboard_application_overview(),
      description: m.dashboard_application_description(),
      allApplications: m.dashboard_all_applications(),
      unavailable: m.dashboard_unavailable(),
      viewDetails: m.dashboard_view_details(),
      retry: m.dashboard_retry(),
      applicationNotFound: m.dashboard_application_not_found(),
      webApplication: m.dashboard_web_application(),
    };
  });
  const application = $derived(overviewQuery.data?.application ?? null);
  const loading = $derived(overviewQuery.isPending);
  const error = $derived(
    overviewQuery.isError
      ? overviewQuery.error instanceof Error ? overviewQuery.error.message : copy.applicationNotFound
      : '',
  );

  const sections = $derived.by(() => {
    dashboard.state.locale.current;
    return [
      { title: m.dashboard_customers(), resource: 'customers' as const },
      { title: m.dashboard_plans(), resource: 'plans' as const },
      { title: m.dashboard_plan_entitlements(), resource: 'entitlements' as const },
      { title: m.dashboard_plan_limits(), resource: 'limits' as const },
      { title: m.dashboard_licenses(), resource: 'licenses' as const },
      { title: m.dashboard_application_keys(), resource: 'keys' as const },
      { title: m.dashboard_releases(), resource: 'releases' as const },
      { title: m.dashboard_trials(), resource: 'trials' as const },
    ];
  });
  const metrics = $derived(sections.map((section) => ({
    ...section,
    count: (overviewQuery.data?.metrics as Record<string, number> | undefined)?.[section.resource] ?? null,
  })));
  const applicationPath = $derived(
    `/applications/${encodeURIComponent(applicationId)}${instanceId ? `/instances/${encodeURIComponent(instanceId)}` : ''}`,
  );

  function load(): void {
    void overviewQuery.refetch();
  }
</script>

<svelte:head>
  <title>{application?.name ?? copy.application} · Mulverse</title>
  <meta name="description" content={copy.description} />
</svelte:head>

<section class="mb-[26px] flex items-end justify-between gap-5 max-[811px]:mb-5 max-[811px]:items-start max-[600px]:flex-col max-[600px]:gap-3">
  <div>
    <h1 class="m-0 text-[23px] font-semibold leading-[1.25] tracking-[-0.035em] max-[760px]:text-[21px] rtl:tracking-normal">{application?.name ?? copy.applicationOverview}</h1>
    {#if application}<div class="mt-2.5 flex gap-[7px]"><Badge variant="outline">{application.application_type === 'web_application' ? copy.webApplication : application.application_type.replaceAll('_', ' ')}</Badge><Badge variant={application.status === 'active' ? 'default' : 'secondary'}>{translateStatus(application.status, dashboard.state.locale.current)}</Badge></div>{/if}
  </div>
  <Button class="shrink-0 max-[811px]:px-2" variant="outline" href="/"><ArrowLeft size={14} class="rtl:rotate-180" />{copy.allApplications}</Button>
</section>

{#if error}<div class="mb-4 flex items-center gap-2.5 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-[11px] text-[11px] text-destructive" role="alert">{error}<Button class="ms-auto" variant="ghost" size="sm" onclick={load}>{copy.retry}</Button></div>{/if}
<ApplicationMetricsGrid
  {metrics}
  {applicationPath}
  {loading}
  unavailableLabel={copy.unavailable}
  viewDetailsLabel={copy.viewDetails}
/>
