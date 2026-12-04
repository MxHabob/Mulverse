<script lang="ts">
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import { Download, RefreshCw, Server } from "@lucide/svelte";
import {
  SvelteGrid,
  downloadText,
  exportRows,
  type GridActionEvent,
  type GridColumnDef,
} from "@mulverse/svelte-grid";
import { Button } from "@mulverse/ui/components/ui/button";
import { Card, CardTitle } from "@mulverse/ui/components/ui/card";
import { getContext } from "svelte";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
} from "#lib/core/dashboard-context.js";
import { translateStatus } from "#lib/localization.js";
import { m } from "#lib/paraglide/messages.js";
import {
  deploymentsQueryOptions,
  updateDeploymentMutationOptions,
} from "#lib/queries.js";
import DeploymentEndpointsSheet from "#lib/features/deployments/deployment-endpoints-sheet.svelte";

const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
const queryClient = useQueryClient();
const deploymentsQuery = createQuery(() => deploymentsQueryOptions());
const updateDeploymentMutation = createMutation(() =>
  updateDeploymentMutationOptions(queryClient),
);

const locale = $derived(dashboard.state.locale.current);
const rows = $derived(deploymentsQuery.data ?? []);
const visibleRows = $derived(
  rows.filter((row) => {
    const q = dashboard.state.searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      row.name.toLowerCase().includes(q) ||
      row.environment.toLowerCase().includes(q) ||
      row.status.toLowerCase().includes(q) ||
      row.verification_status.toLowerCase().includes(q)
    );
  }),
);

const columns = $derived<GridColumnDef[]>([
  {
    id: "name",
    prop: "name",
    header: m.dashboard_column_name(),
    width: 200,
    sortable: true,
    readonly: true,
  },
  {
    id: "environment",
    prop: "environment",
    header: m.dashboard_environment(),
    width: 140,
    sortable: true,
    readonly: true,
  },
  {
    id: "status",
    prop: "status",
    header: m.dashboard_column_status(),
    width: 130,
    type: "badge",
    sortable: true,
    readonly: true,
    accessor: (row) => translateStatus(String(row.status ?? ""), locale),
  },
  {
    id: "verification_status",
    prop: "verification_status",
    header: m.dashboard_verification(),
    width: 150,
    type: "badge",
    sortable: true,
    readonly: true,
    accessor: (row) =>
      translateStatus(String(row.verification_status ?? ""), locale),
  },
  {
    id: "created_at",
    prop: "created_at",
    header: m.dashboard_column_created(),
    width: 160,
    type: "date",
    sortable: true,
    readonly: true,
  },
  {
    id: "actions",
    prop: "actions",
    header: m.dashboard_column_action(),
    pin: "right" as const,
    width: 120,
    type: "action",
    readonly: true,
    sortable: false,
    meta: {
      items: [
        {
          id: "endpoints",
          icon: "Globe",
          label: m.dashboard_endpoints(),
          variant: "ghost" as const,
        },
        {
          id: "activate",
          icon: "CheckCircle2",
          label: m.dashboard_active(),
          variant: "ghost" as const,
        },
        {
          id: "suspend",
          icon: "Ban",
          label: m.dashboard_suspended(),
          variant: "destructive" as const,
        },
      ],
    },
  },
]);

function exportCsv(): void {
  const csv = exportRows(visibleRows as Record<string, unknown>[], columns, {
    format: "csv",
    scope: "all",
  });
  downloadText("deployments.csv", csv, "text/csv;charset=utf-8");
}

const loading = $derived(deploymentsQuery.isPending);
const error = $derived(
  deploymentsQuery.error instanceof Error
    ? deploymentsQuery.error.message
    : deploymentsQuery.isError
      ? m.dashboard_action_failed()
      : "",
);

let endpointsTarget = $state<{ id: string; name: string } | null>(null);
let endpointsOpen = $state(false);

async function handleAction(event: GridActionEvent): Promise<void> {
  const id = String(event.row.id ?? "");
  if (!id) return;
  if (event.actionId === "endpoints" || event.actionId === "dblclick") {
    endpointsTarget = { id, name: String(event.row.name ?? id) };
    endpointsOpen = true;
    return;
  }
  if (event.actionId !== "suspend" && event.actionId !== "activate") return;
  const nextStatus = event.actionId === "suspend" ? "suspended" : "active";
  try {
    await updateDeploymentMutation.mutateAsync({
      id,
      input: { status: nextStatus },
    });
    dashboard.notify(m.dashboard_deployment_updated(), "success");
  } catch (reason) {
    dashboard.notify(
      reason instanceof Error ? reason.message : m.dashboard_action_failed(),
      "error",
    );
  }
}
</script>

<svelte:head>
  <title>{m.dashboard_deployments()} · Mulverse</title>
  <meta name="description" content={m.dashboard_deployments_intro()} />
</svelte:head>

<section class="mb-6 flex flex-wrap items-center justify-between gap-4">
  <h1 class="m-0 text-xl font-semibold tracking-tight">
    {m.dashboard_deployments()}
  </h1>
  <div class="flex items-center gap-2">
    <Button variant="outline" size="sm" onclick={exportCsv} disabled={visibleRows.length === 0}>
      <Download size={14} />
      {m.dashboard_export_csv()}
    </Button>
    <Button variant="outline" size="sm" onclick={() => deploymentsQuery.refetch()} loading={deploymentsQuery.isFetching}>
      <RefreshCw size={14} />
      {m.dashboard_refresh()}
    </Button>
  </div>
</section>

{#if error}
  <div class="mb-4 flex items-center gap-2.5 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-xs text-destructive" role="alert">
    <span>{error}</span>
    <Button class="ms-auto" variant="outline" size="sm" onclick={() => deploymentsQuery.refetch()}>
      {m.dashboard_retry()}
    </Button>
  </div>
{:else if !loading && visibleRows.length === 0}
  <Card class="flex min-h-[240px] flex-col items-center justify-center gap-2 border-dashed bg-card p-8 text-center">
    <span class="grid size-10 place-items-center rounded-lg border border-border bg-background text-muted-foreground">
      <Server size={20} />
    </span>
    <CardTitle class="text-sm font-semibold">{m.dashboard_no_matching_records()}</CardTitle>
    <p class="m-0 text-xs text-muted-foreground">{m.dashboard_records_will_appear()}</p>
  </Card>
{:else}
  <div class="overflow-hidden rounded-lg border border-border bg-card">
    <SvelteGrid
      source={visibleRows as Record<string, unknown>[]}
      {columns}
      {loading}
      height="min(74vh, calc(100dvh - 180px), 780px)"
      autoFit={true}
      rtl={locale === 'ar'}
      onaction={handleAction}
    />
  </div>
{/if}

{#if endpointsTarget}
  <DeploymentEndpointsSheet
    bind:open={endpointsOpen}
    deploymentId={endpointsTarget.id}
    deploymentName={endpointsTarget.name}
    onNotify={dashboard.notify}
    onClose={() => {
      endpointsOpen = false;
      endpointsTarget = null;
    }}
  />
{/if}
