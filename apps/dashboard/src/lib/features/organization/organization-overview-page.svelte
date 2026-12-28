<script lang="ts">
import { goto } from "$app/navigation";
import { createQuery } from "@tanstack/svelte-query";
import { ArrowUpRight, Plus } from "@lucide/svelte";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Button } from "@mulverse/ui/components/ui/button";
import { Link } from "@mulverse/ui/components/ui/link";
import { getContext } from "svelte";
import { fromStore } from "svelte/store";
import WorldMap from "#lib/components/world-map.svelte";
import { auth } from "#lib/core/auth.js";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
} from "#lib/core/dashboard-context.js";
import { translateStatus } from "#lib/localization.js";
import { m } from "#lib/paraglide/messages.js";
import {
  applicationDashboardsQueryOptions,
  fleetOverviewQueryOptions,
  organizationOverviewQueryOptions,
} from "#lib/queries.js";

const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
const authState = fromStore(auth);
const token = $derived(authState.current.token);
const overviewQuery = createQuery(() => organizationOverviewQueryOptions());
const appsQuery = createQuery(() => applicationDashboardsQueryOptions());
const fleetQuery = createQuery(() => fleetOverviewQueryOptions(token));

const overview = $derived(overviewQuery.data);
const apps = $derived(appsQuery.data ?? []);
const loading = $derived(overviewQuery.isPending);
const error = $derived(
  overviewQuery.error instanceof Error
    ? overviewQuery.error.message
    : overviewQuery.isError
      ? m.dashboard_action_failed()
      : "",
);
const locale = $derived(dashboard.state.locale.current);

const kpiCards = $derived.by(() => {
  locale;
  if (!overview) return [];
  return [
    {
      title: m.dashboard_applications_title(),
      value: overview.applications_total,
      sub: m.dashboard_active_count({
        active: String(overview.applications_active),
      }),
      href: "/applications",
    },
    {
      title: m.dashboard_customers(),
      value: overview.customers_total,
      sub: m.dashboard_active_count({
        active: String(overview.customers_active),
      }),
      href: "/customers",
    },
    {
      title: m.dashboard_licenses(),
      value: overview.licenses_total,
      sub: `${overview.keys_total} ${m.dashboard_application_keys()} · ${overview.activations_total} ${m.dashboard_activations()}`,
      href: "/applications",
    },
    {
      title: m.dashboard_deployments(),
      value: overview.deployments_total,
      sub:
        overview.deployments_pending_verification > 0
          ? m.dashboard_pending_verification({
              count: String(overview.deployments_pending_verification),
            })
          : m.dashboard_active_count({
              active: String(overview.deployments_active),
            }),
      href: "/deployments",
    },
    {
      title: m.dashboard_employees(),
      value: overview.employees_total,
      sub: `${overview.departments_total} ${m.dashboard_departments()} · ${overview.company_roles_total} ${m.dashboard_company_roles()}`,
      href: "/employees",
    },
    {
      title: m.dashboard_trials(),
      value: overview.trials_total,
      sub: `${m.dashboard_active_count({ active: String(overview.trials_active) })} · ${overview.users_total} ${m.dashboard_team_tab()}`,
      href: "/trials",
    },
  ];
});

function formatDate(value: string): string {
  try {
    return new Intl.DateTimeFormat(locale === "ar" ? "ar" : "en", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}
</script>

<svelte:head>
  <title>{m.dashboard_org_overview_title()} · Mulverse</title>
</svelte:head>

<section class="mb-5 flex flex-wrap items-center justify-end gap-2">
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
      <span class="h-[88px] animate-pulse rounded-lg bg-muted/30"></span>
    {/each}
  </div>
{:else if overview}
  <div class="mb-7 grid grid-cols-3 gap-x-6 gap-y-4 border-b border-border/40 pb-6 max-[960px]:grid-cols-2 max-[600px]:grid-cols-1">
    {#each kpiCards as kpi (kpi.title)}
      <Link href={kpi.href} class="group block rounded-lg px-2 py-2 no-underline transition-colors hover:bg-muted/30 hover:no-underline">
        <div class="text-xs font-medium text-muted-foreground">{kpi.title}</div>
        <div class="mt-1 text-2xl font-semibold tracking-tight text-foreground">{kpi.value}</div>
        <p class="mt-1 mb-0 truncate text-[11px] text-muted-foreground">{kpi.sub}</p>
      </Link>
    {/each}
  </div>
{/if}

<div class="mb-8 border-b border-border/40 pb-7">
  <WorldMap
    items={fleetQuery.data?.items ?? []}
    {locale}
    loading={fleetQuery.isPending}
    onSelectCountry={(code) =>
      void goto(code ? `/fleet?country=${encodeURIComponent(code)}` : "/fleet")}
  />
</div>

<div class="grid grid-cols-[1.2fr_1fr] gap-8 max-[960px]:grid-cols-1">
  <section class="flex flex-col">
    <div class="flex items-center justify-between pb-3">
      <h2 class="m-0 text-xs font-semibold text-foreground">{m.dashboard_applications_health()}</h2>
      <Button variant="ghost" size="sm" href="/applications">
        {m.dashboard_view_all()}
        <ArrowUpRight size={13} />
      </Button>
    </div>
    {#if appsQuery.isPending}
      <div class="h-24 animate-pulse rounded-md bg-muted/40"></div>
    {:else if apps.length === 0}
      <div class="py-6 text-center text-xs text-muted-foreground">
        {m.dashboard_no_applications_yet()}
      </div>
    {:else}
      <div class="divide-y divide-border/50">
        {#each apps.slice(0, 6) as item (item.application.id)}
          <Link
            href={`/applications/${encodeURIComponent(item.application.id)}`}
            class="flex items-center justify-between gap-3 px-1 py-3 no-underline transition-colors duration-[var(--duration-fast)] hover:bg-muted/30 hover:no-underline"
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
  </section>

  <section class="flex flex-col">
    <div class="flex items-center justify-between pb-3">
      <h2 class="m-0 text-xs font-semibold text-foreground">{m.dashboard_recent_activity()}</h2>
      <Button variant="ghost" size="sm" href="/audit">
        {m.dashboard_view_all()}
        <ArrowUpRight size={13} />
      </Button>
    </div>
    {#if loading}
      <div class="h-24 animate-pulse rounded-md bg-muted/40"></div>
    {:else if !overview?.recent_audit?.length}
      <div class="py-6 text-center text-xs text-muted-foreground">
        {m.dashboard_no_recent_activity()}
      </div>
    {:else}
      <div class="divide-y divide-border/50">
        {#each overview.recent_audit as event (event.id)}
          <div class="flex items-start justify-between gap-3 px-1 py-2.5">
            <div class="min-w-0">
              <div class="truncate text-xs font-medium text-foreground">{event.event_type}</div>
              <p class="mt-0.5 mb-0 truncate text-[11px] text-muted-foreground">
                {event.details || `${event.resource_type} · ${event.resource_id}`}
              </p>
            </div>
            <span class="shrink-0 text-[10px] text-muted-foreground">
              {formatDate(event.timestamp)}
            </span>
          </div>
        {/each}
      </div>
    {/if}
  </section>
</div>
