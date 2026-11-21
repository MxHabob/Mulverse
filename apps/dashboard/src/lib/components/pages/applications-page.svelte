<script lang="ts">
  import { createQuery } from '@tanstack/svelte-query';
  import { ArrowUpRight, Box, Plus } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Link } from '@mulverse/ui/components/ui/link';
  import { m } from '#lib/paraglide/messages.js';
  import { translateStatus } from '#lib/localization.js';
  import { getContext } from 'svelte';
  import { applicationDashboardsQueryOptions } from '#lib/queries.js';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/dashboard-context.js';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const copy = $derived.by(() => {
    dashboard.state.locale.current;
    return {
      title: m.dashboard_applications_title(),
      intro: m.dashboard_applications_intro(),
      createApplication: m.dashboard_create_application(),
      loading: m.dashboard_loading_applications(),
      noApplications: m.dashboard_no_applications_yet(),
      createFirstApplication: m.dashboard_create_first_application(),
      tryAgain: m.dashboard_try_again(),
      couldNotLoad: m.dashboard_could_not_load_applications(),
      active: m.dashboard_active(),
      updated: m.dashboard_updated(),
      customers: m.dashboard_customers(),
      plans: m.dashboard_plans(),
      licenses: m.dashboard_licenses(),
    };
  });
  const applicationsQuery = createQuery(() => applicationDashboardsQueryOptions());
  const applications = $derived(applicationsQuery.data ?? []);
  const loading = $derived(applicationsQuery.isPending);
  const error = $derived(
    applicationsQuery.error instanceof Error
      ? applicationsQuery.error.message
      : applicationsQuery.isError ? copy.couldNotLoad : '',
  );

  function display(value: unknown): string {
    return typeof value === 'string' ? value : '';
  }

  function formatUpdatedAt(value: unknown): string {
    if (typeof value !== 'string') return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const locale = dashboard.state.locale.current === 'ar' ? 'ar' : 'en';
    return `${copy.updated} ${date.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }

  function load(): void {
    void applicationsQuery.refetch();
  }
</script>

<svelte:head>
  <title>{copy.title} · Mulverse</title>
  <meta name="description" content={copy.intro} />
</svelte:head>

<section class="mb-9 flex items-center justify-between gap-4 max-[811px]:mb-6 max-[811px]:flex-wrap">
  <h1 class="m-0 text-2xl font-semibold leading-tight tracking-[-0.035em] rtl:tracking-normal">{copy.title}</h1>
  <Button onclick={() => dashboard.openCreate('applications')}><Plus size={15} />{copy.createApplication}</Button>
</section>

{#if loading}
  <div class="grid grid-cols-[repeat(auto-fill,minmax(240px,288px))] gap-3.5 max-[600px]:grid-cols-1" aria-label={copy.loading}>
    {#each [1, 2, 3] as item (item)}<span class="h-[246px] animate-pulse rounded-xl border border-border bg-gradient-to-br from-card via-muted to-card"></span>{/each}
  </div>
{:else if error}
  <div class="flex items-center gap-2.5 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-[11px] text-[11px] text-destructive" role="alert">{error}<Button class="ms-auto" variant="outline" size="sm" onclick={load}>{copy.tryAgain}</Button></div>
{:else if applications.length === 0}
  <Card class="flex min-h-[260px] items-center justify-center gap-0 border-dashed bg-card p-[30px] text-center">
    <span class="grid size-[42px] place-items-center rounded-lg border border-border bg-background text-muted-foreground"><Box size={21} /></span>
    <CardTitle class="mt-3.5 mb-1 text-[13px] font-semibold">{copy.noApplications}</CardTitle>
    <p class="mb-4 text-[11px] text-muted-foreground">{copy.createFirstApplication}</p>
    <Button onclick={() => dashboard.openCreate('applications')}><Plus size={15} />{copy.createApplication}</Button>
  </Card>
{:else}
  <div class="grid grid-cols-[repeat(auto-fill,minmax(240px,288px))] gap-3.5 max-[600px]:grid-cols-1">
    {#each applications as summary (summary.application.id)}
      {@const application = summary.application}
      <Link
        class="group block rounded-xl no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover:no-underline"
        variant="secondary"
        href={`/applications/${encodeURIComponent(application.id)}`}
      >
        <Card class="min-h-[216px] gap-0 border-border bg-card">
          <CardHeader class="flex min-h-[58px] grid-cols-[auto_1fr_auto] items-center gap-2.5">
            <span class="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-background text-muted-foreground"><Box size={17} /></span>
            <code class="min-w-0 truncate font-mono text-[11px] text-muted-foreground">{display(application.stable_key) || display(application.slug)}</code>
            <ArrowUpRight size={16} class="text-muted-foreground" />
          </CardHeader>
          <CardContent class="flex-1 pt-4">
            <div class="flex items-center justify-between gap-2">
              <CardTitle class="truncate text-[15px] font-semibold">{display(application.name)}</CardTitle>
              <Badge variant={application.status === 'active' ? 'default' : 'secondary'}>{display(application.status) ? translateStatus(display(application.status), dashboard.state.locale.current) : copy.active}</Badge>
            </div>
            <div class="mt-5 grid grid-cols-3 gap-2 border-t border-border pt-3">
              <div class="min-w-0">
                <span class="block truncate text-[10px] text-muted-foreground">{copy.customers}</span>
                <strong class="mt-1 block text-sm font-semibold">{summary.metrics.customers}</strong>
              </div>
              <div class="min-w-0">
                <span class="block truncate text-[10px] text-muted-foreground">{copy.plans}</span>
                <strong class="mt-1 block text-sm font-semibold">{summary.metrics.plans}</strong>
              </div>
              <div class="min-w-0">
                <span class="block truncate text-[10px] text-muted-foreground">{copy.licenses}</span>
                <strong class="mt-1 block text-sm font-semibold">{summary.metrics.licenses}</strong>
              </div>
            </div>
          </CardContent>
          <CardFooter class="min-h-10 text-[11px] text-muted-foreground">{formatUpdatedAt(application.updated_at)}</CardFooter>
        </Card>
      </Link>
    {/each}
  </div>
{/if}
