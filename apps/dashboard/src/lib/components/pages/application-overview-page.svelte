<script lang="ts">
  import { page } from '$app/state';
  import { createQuery } from '@tanstack/svelte-query';
  import { ArrowRight, Building2, ClipboardList, KeyRound, ShieldCheck } from '@lucide/svelte';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent } from '@mulverse/ui/components/ui/card';
  import { Link } from '@mulverse/ui/components/ui/link';
  import { m } from '#lib/paraglide/messages.js';
  import { translateStatus } from '#lib/localization.js';
  import { getContext } from 'svelte';
  import { applicationOverviewQueryOptions } from '#lib/queries.js';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/dashboard-context.js';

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
      { title: m.dashboard_customers(), resource: 'customers' as const, icon: Building2 },
      { title: m.dashboard_plans(), resource: 'plans' as const, icon: ShieldCheck },
      { title: m.dashboard_licenses(), resource: 'licenses' as const, icon: KeyRound },
      { title: m.dashboard_application_keys(), resource: 'keys' as const, icon: KeyRound },
      { title: m.dashboard_releases(), resource: 'releases' as const, icon: ClipboardList },
      { title: m.dashboard_trials(), resource: 'trials' as const, icon: ClipboardList },
    ];
  });
  const metrics = $derived(sections.map((section) => ({
    ...section,
    count: overviewQuery.data?.metrics[section.resource] ?? null,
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
  <Button class="shrink-0 max-[811px]:px-2" variant="outline" href="/"><ArrowRight size={14} />{copy.allApplications}</Button>
</section>

{#if error}<div class="mb-4 flex items-center gap-2.5 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-[11px] text-[11px] text-destructive" role="alert">{error}<Button class="ms-auto" variant="ghost" size="sm" onclick={load}>{copy.retry}</Button></div>{/if}
<div class="grid grid-cols-6 gap-3 max-[1100px]:grid-cols-3 max-[811px]:grid-cols-2 max-[420px]:grid-cols-1">
  {#each metrics as metric}
    {@const Icon = metric.icon}
    <Link
      class="block rounded-lg no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover:no-underline"
      variant="secondary"
      href={`${applicationPath}/${metric.resource}`}
    >
      <Card class="min-h-[108px] gap-0 border-border bg-card">
        <CardContent class="grid grid-cols-[1fr_auto] content-start gap-[7px] p-3.5">
          <span class="text-[10px] text-muted-foreground">{metric.title}</span><Icon size={17} class="text-muted-foreground" />
          <strong class="col-span-full mt-[5px] text-[23px] font-semibold tracking-[-0.03em]">{loading ? '…' : metric.count === null ? '—' : metric.count}</strong>
          <span class="col-span-full flex items-center gap-1 text-[9px] text-muted-foreground">{metric.count === null ? copy.unavailable : copy.viewDetails} <ArrowRight size={13} class="text-primary rtl:rotate-180" /></span>
        </CardContent>
      </Card>
    </Link>
  {/each}
</div>
<div class="mt-7 grid grid-cols-3 gap-[9px] max-[760px]:grid-cols-2 max-[420px]:grid-cols-1">
  {#each sections as section}
    {@const Icon = section.icon}
    <Button
      href={`${applicationPath}/${section.resource}`}
      variant="outline"
      class="h-auto min-h-[54px] w-full justify-start gap-2.5 whitespace-normal px-[11px] py-[9px] text-start text-[11px] font-medium motion-safe:hover:translate-y-0 motion-safe:hover:shadow-none"
    >
      <span class="grid size-[29px] place-items-center rounded-md bg-background text-primary"><Icon size={17} /></span><span>{section.title}</span><ArrowRight size={14} class="ms-auto text-muted-foreground rtl:rotate-180" />
    </Button>
  {/each}
</div>
