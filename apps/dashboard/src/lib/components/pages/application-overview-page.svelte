<script lang="ts">
  import { page } from '$app/state';
  import { createQuery } from '@tanstack/svelte-query';
  import { ArrowRight, Building2, ClipboardList, KeyRound, ShieldCheck } from '@lucide/svelte';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { m } from '#lib/paraglide/messages.js';
  import { translateStatus } from '#lib/localization.js';
  import { getContext } from 'svelte';
  import { applicationOverviewQueryOptions } from '#lib/queries.js';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/dashboard-context.js';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const applicationId = $derived(page.params.applicationId ?? '');
  const overviewQuery = createQuery(() => applicationOverviewQueryOptions(applicationId));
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
      partialData: m.dashboard_partial_application_data(),
      webApplication: m.dashboard_web_application(),
      trials: m.dashboard_trials(),
    };
  });
  const application = $derived(overviewQuery.data?.application ?? null);
  const loading = $derived(overviewQuery.isPending);
  const error = $derived(
    overviewQuery.isError
      ? overviewQuery.error instanceof Error && overviewQuery.error.message === 'Application not found.'
        ? copy.applicationNotFound
        : overviewQuery.error instanceof Error ? overviewQuery.error.message : copy.applicationNotFound
      : overviewQuery.data?.hasPartialData ? copy.partialData : '',
  );

  const sections = $derived.by(() => {
    dashboard.state.locale.current;
    return [
      { title: m.dashboard_customers(), resource: 'customers' as const, icon: Building2 },
      { title: m.dashboard_plans(), resource: 'plans' as const, icon: ShieldCheck },
      { title: m.dashboard_licenses(), resource: 'licenses' as const, icon: KeyRound },
      { title: m.dashboard_application_keys(), resource: 'keys' as const, icon: KeyRound },
      { title: m.dashboard_releases(), resource: 'releases' as const, icon: ClipboardList },
    ];
  });
  const metrics = $derived(sections.map((section) => ({
    ...section,
    count: overviewQuery.data?.counts[section.resource] ?? null,
  })));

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
<div class="grid grid-cols-5 gap-3 max-[1100px]:grid-cols-3 max-[811px]:grid-cols-2 max-[420px]:grid-cols-1">
  {#each metrics as metric}
    {@const Icon = metric.icon}
    <a class="grid min-h-[108px] grid-cols-[1fr_auto] content-start gap-[7px] rounded-lg border border-border bg-card p-3.5" href={`/applications/${encodeURIComponent(applicationId)}/${metric.resource}`}>
      <span class="text-[10px] text-muted-foreground">{metric.title}</span><Icon size={17} class="text-muted-foreground" />
      <strong class="col-span-full mt-[5px] text-[23px] font-semibold tracking-[-0.03em]">{loading ? '…' : metric.count === null ? '—' : metric.count}</strong>
      <span class="col-span-full flex items-center gap-1 text-[9px] text-muted-foreground">{metric.count === null ? copy.unavailable : copy.viewDetails} <ArrowRight size={13} class="text-primary rtl:rotate-180" /></span>
    </a>
  {/each}
</div>
<div class="mt-7 grid grid-cols-3 gap-[9px] max-[760px]:grid-cols-2 max-[420px]:grid-cols-1">
  {#each sections as section}
    {@const Icon = section.icon}
    <a href={`/applications/${encodeURIComponent(applicationId)}/${section.resource}`} class="flex min-h-[54px] items-center gap-2.5 rounded-md border border-border bg-card px-[11px] py-[9px] text-[11px] font-medium">
      <span class="grid size-[29px] place-items-center rounded-md bg-background text-primary"><Icon size={17} /></span><span>{section.title}</span><ArrowRight size={14} class="ms-auto text-muted-foreground rtl:rotate-180" />
    </a>
  {/each}
  <a href={`/applications/${encodeURIComponent(applicationId)}/trials`} class="flex min-h-[54px] items-center gap-2.5 rounded-md border border-border bg-card px-[11px] py-[9px] text-[11px] font-medium">
    <span class="grid size-[29px] place-items-center rounded-md bg-background text-primary"><Building2 size={17} /></span><span>{copy.trials}</span><ArrowRight size={14} class="ms-auto text-muted-foreground rtl:rotate-180" />
  </a>
</div>
