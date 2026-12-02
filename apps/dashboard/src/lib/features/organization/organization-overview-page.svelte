<script lang="ts">
  import { createQuery } from '@tanstack/svelte-query';
  import { ArrowUpRight, Plus } from '@lucide/svelte';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Link } from '@mulverse/ui/components/ui/link';
  import { getContext } from 'svelte';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import { translateStatus } from '#lib/localization.js';
  import { m } from '#lib/paraglide/messages.js';
  import {
    applicationDashboardsQueryOptions,
    organizationOverviewQueryOptions,
  } from '#lib/queries.js';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const overviewQuery = createQuery(() => organizationOverviewQueryOptions());
  const appsQuery = createQuery(() => applicationDashboardsQueryOptions());

  const overview = $derived(overviewQuery.data);
  const apps = $derived(appsQuery.data ?? []);
  const loading = $derived(overviewQuery.isPending);
  const error = $derived(
    overviewQuery.error instanceof Error
      ? overviewQuery.error.message
      : overviewQuery.isError
        ? m.dashboard_action_failed()
        : '',
  );
  const locale = $derived(dashboard.state.locale.current);

  const kpiCards = $derived.by(() => {
    locale;
    if (!overview) return [];
    return [
      {
        title: m.dashboard_applications_title(),
        value: overview.applications_total,
        sub: m.dashboard_active_count({ active: String(overview.applications_active) }),
        href: '/applications',
      },
      {
        title: m.dashboard_customers(),
        value: overview.customers_total,
        sub: m.dashboard_active_count({ active: String(overview.customers_active) }),
        href: '/customers',
      },
      {
        title: m.dashboard_licenses(),
        value: overview.licenses_total,
        sub: `${overview.keys_total} ${m.dashboard_application_keys()} · ${overview.activations_total} ${m.dashboard_activations()}`,
        href: '/applications',
      },
      {
        title: m.dashboard_deployments(),
        value: overview.deployments_total,
        sub: overview.deployments_pending_verification > 0
          ? m.dashboard_pending_verification({ count: String(overview.deployments_pending_verification) })
          : m.dashboard_active_count({ active: String(overview.deployments_active) }),
        href: '/deployments',
      },
      {
        title: m.dashboard_employees(),
        value: overview.employees_total,
        sub: `${overview.departments_total} ${m.dashboard_departments()} · ${overview.company_roles_total} ${m.dashboard_company_roles()}`,
        href: '/employees',
      },
      {
        title: m.dashboard_trials(),
        value: overview.trials_total,
        sub: `${m.dashboard_active_count({ active: String(overview.trials_active) })} · ${overview.users_total} ${m.dashboard_team_tab()}`,
        href: '/trials',
      },
    ];
  });

  function formatDate(value: string): string {
    try {
      return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(value));
    } catch {
      return value;
    }
  }
</script>

<svelte:head>
  <title>{m.dashboard_org_overview_title()} · Mulverse</title>
</svelte:head>

<section class="mb-7 flex flex-wrap items-center justify-between gap-4">
  <h1 class="m-0 text-xl font-semibold tracking-tight">
    {m.dashboard_org_overview_title()}
  </h1>
  <div class="flex flex-wrap items-center gap-2">
    <Button variant="outline" size="sm" onclick={() => dashboard.openCreate('customers')}>
      <Plus size={14} />
      {m.dashboard_add_customer()}
    </Button>
    <Button size="sm" onclick={() => dashboard.openCreate('applications')}>
      <Plus size={14} />
      {m.dashboard_create_application()}
    </Button>
  </div>
</section>

{#if error}
  <div class="mb-5 flex items-center gap-2.5 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-xs text-destructive" role="alert">
    <span>{error}</span>
    <Button class="ms-auto" variant="outline" size="sm" onclick={() => overviewQuery.refetch()}>
      {m.dashboard_retry()}
    </Button>
  </div>
{/if}

{#if loading}
  <div class="mb-7 grid grid-cols-3 gap-4 max-[960px]:grid-cols-2 max-[600px]:grid-cols-1">
    {#each [1, 2, 3, 4, 5, 6] as item (item)}
      <span class="h-[104px] animate-pulse rounded-lg border border-border/60 bg-card"></span>
    {/each}
  </div>
{:else if overview}
  <div class="mb-7 grid grid-cols-3 gap-4 max-[960px]:grid-cols-2 max-[600px]:grid-cols-1">
    {#each kpiCards as kpi (kpi.title)}
      <Link href={kpi.href} class="group block no-underline hover:no-underline">
        <Card class="h-full gap-0 rounded-lg border-border/60 bg-card transition-colors duration-[var(--duration-fast)] group-hover:border-border group-hover:shadow-[var(--shadow-sm)]">
          <CardHeader class="px-5 pt-4 pb-1">
            <CardTitle class="text-xs font-medium text-muted-foreground">{kpi.title}</CardTitle>
          </CardHeader>
          <CardContent class="px-5 pt-0 pb-4">
            <div class="text-2xl font-semibold tracking-tight text-foreground">{kpi.value}</div>
            <p class="mt-1 mb-0 truncate text-[11px] text-muted-foreground">{kpi.sub}</p>
          </CardContent>
        </Card>
      </Link>
    {/each}
  </div>
{/if}

<div class="grid grid-cols-[1.2fr_1fr] gap-5 max-[960px]:grid-cols-1">
  <Card class="gap-0 rounded-lg border-border/60 bg-card">
    <CardHeader class="flex flex-row items-center justify-between px-5 py-3.5">
      <CardTitle class="text-xs font-semibold">{m.dashboard_applications_health()}</CardTitle>
      <Button variant="ghost" size="sm" href="/applications">
        {m.dashboard_view_all()}
        <ArrowUpRight size={13} />
      </Button>
    </CardHeader>
    <CardContent class="p-0">
      {#if appsQuery.isPending}
        <div class="p-5">
          <div class="h-24 animate-pulse rounded-md bg-muted"></div>
        </div>
      {:else if apps.length === 0}
        <div class="p-6 text-center text-xs text-muted-foreground">
          {m.dashboard_no_applications_yet()}
        </div>
      {:else}
        <div class="divide-y divide-border/60">
          {#each apps.slice(0, 6) as item (item.application.id)}
            <Link
              href={`/applications/${encodeURIComponent(item.application.id)}`}
              class="flex items-center justify-between gap-3 px-5 py-3 no-underline transition-colors duration-[var(--duration-fast)] hover:bg-muted/40 hover:no-underline"
            >
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="truncate text-xs font-semibold text-foreground">{item.application.name}</span>
                  <Badge variant={item.application.status === 'active' ? 'lime' : 'secondary'}>
                    {translateStatus(item.application.status, locale)}
                  </Badge>
                </div>
                <p class="mt-0.5 mb-0 truncate text-[11px] text-muted-foreground">
                  {item.metrics.customers} {m.dashboard_customers()} · {item.metrics.plans} {m.dashboard_plans()} · {item.metrics.licenses} {m.dashboard_licenses()}
                </p>
              </div>
              <ArrowUpRight size={14} class="shrink-0 text-muted-foreground" />
            </Link>
          {/each}
        </div>
      {/if}
    </CardContent>
  </Card>

  <Card class="gap-0 rounded-lg border-border/60 bg-card">
    <CardHeader class="flex flex-row items-center justify-between px-5 py-3.5">
      <CardTitle class="text-xs font-semibold">{m.dashboard_recent_activity()}</CardTitle>
      <Button variant="ghost" size="sm" href="/audit">
        {m.dashboard_view_all()}
        <ArrowUpRight size={13} />
      </Button>
    </CardHeader>
    <CardContent class="p-0">
      {#if loading}
        <div class="p-5">
          <div class="h-24 animate-pulse rounded-md bg-muted"></div>
        </div>
      {:else if !overview?.recent_audit?.length}
        <div class="p-6 text-center text-xs text-muted-foreground">
          {m.dashboard_no_recent_activity()}
        </div>
      {:else}
        <div class="divide-y divide-border/60">
          {#each overview.recent_audit as event (event.id)}
            <div class="flex items-start justify-between gap-3 px-5 py-2.5">
              <div class="min-w-0">
                <div class="truncate text-xs font-medium text-foreground">{event.event_type}</div>
                <p class="mt-0.5 mb-0 truncate text-[11px] text-muted-foreground">
                  {event.details || `${event.resource_type} · ${event.resource_id}`}
                </p>
              </div>
              <span class="shrink-0 text-[10px] text-muted-foreground">
                {formatDate(event.created_at)}
              </span>
            </div>
          {/each}
        </div>
      {/if}
    </CardContent>
  </Card>
</div>
