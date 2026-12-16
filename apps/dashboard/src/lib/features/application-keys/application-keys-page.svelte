<script lang="ts">
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import {
  CircleAlert,
  Download,
  KeyRound,
  Plus,
  RefreshCw,
} from "@lucide/svelte";
import type { GeneratedKeyResponse } from "@mulverse/sdk";
import { Button } from "@mulverse/ui/components/ui/button";
import { Card, CardTitle } from "@mulverse/ui/components/ui/card";
import {
  SvelteGrid,
  type GridActionEvent,
  type GridColumnDef,
} from "@mulverse/svelte-grid";
import { getContext } from "svelte";
import { m } from "#lib/paraglide/messages.js";
import { translateStatus } from "#lib/localization.js";
import { type ApplicationKeyFormValues } from "#lib/schemas.js";
import {
  applicationKeyOptionsQueryOptions,
  applicationKeysQueryOptions,
  generateApplicationKeyMutationOptions,
  generateApplicationKeysBatchMutationOptions,
  resourceQueryOptions,
  revokeApplicationKeyMutationOptions,
  updateApplicationKeyMutationOptions,
  type DashboardRecord,
} from "#lib/queries.js";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
} from "#lib/core/dashboard-context.js";
import ApplicationKeySheet from "#lib/features/application-keys/application-key-sheet.svelte";
import GeneratedKeysDialog from "#lib/features/application-keys/generated-keys-dialog.svelte";
import RevokeApplicationKeyDialog from "#lib/features/application-keys/revoke-application-key-dialog.svelte";

type Props = {
  applicationId: string;
};
type FormMode = "create" | "edit";

let { applicationId }: Props = $props();
const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
const queryClient = useQueryClient();
let showForm = $state(false);
let formMode = $state<FormMode>("create");
let editingKeyId = $state("");
const keyQuery = createQuery(() => applicationKeysQueryOptions(applicationId));
const keyOptionsQuery = createQuery(() =>
  applicationKeyOptionsQueryOptions(applicationId),
);
const customersQuery = createQuery(() => resourceQueryOptions("customers", ""));
const generateMutation = createMutation(() =>
  generateApplicationKeyMutationOptions(queryClient, applicationId),
);
const generateBatchMutation = createMutation(() =>
  generateApplicationKeysBatchMutationOptions(queryClient, applicationId),
);
const updateMutation = createMutation(() =>
  updateApplicationKeyMutationOptions(queryClient, applicationId),
);
const revokeMutation = createMutation(() =>
  revokeApplicationKeyMutationOptions(queryClient, applicationId),
);
const rows: DashboardRecord[] = $derived(
  (keyQuery.data ?? []).map((row) => ({ ...row })),
);
const customers = $derived(customersQuery.data ?? []);
const options = $derived(keyOptionsQuery.data);
const isFetching = $derived(keyQuery.isFetching);
const filteredRows = $derived.by(() => {
  const search = dashboard.state.searchQuery.trim().toLowerCase();
  if (!search) return rows;
  return rows.filter((row) =>
    Object.values(row).some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(search),
    ),
  );
});
const gridColumns = $derived.by(() => {
  dashboard.state.locale.current;
  return [
    {
      id: "key_prefix",
      prop: "key_prefix",
      header: m.dashboard_column_key(),
      width: 130,
      type: "text",
      readonly: true,
      sortable: true,
      cellClass: "font-mono text-muted-foreground",
    },
    {
      id: "key_type",
      prop: "key_type",
      header: m.dashboard_column_type(),
      width: 115,
      type: "text",
      readonly: true,
      sortable: true,
      accessor: (row) =>
        row.key_type === "customer_bound"
          ? m.dashboard_customer_bound_key()
          : m.dashboard_redeemable_key(),
    },
    {
      id: "customer_name",
      prop: "customer_name",
      header: m.dashboard_column_customer(),
      width: 130,
      type: "text",
      readonly: true,
      sortable: true,
    },
    {
      id: "plan_name",
      prop: "plan_name",
      header: m.dashboard_column_plan(),
      width: 120,
      type: "text",
      readonly: true,
      sortable: true,
      accessor: (row) => row.plan_name ?? row.edition_name,
    },
    {
      id: "created_at",
      prop: "created_at",
      header: m.dashboard_column_created(),
      width: 115,
      type: "date",
      readonly: true,
      sortable: true,
    },
    {
      id: "expires_at",
      prop: "expires_at",
      header: m.dashboard_key_expires(),
      width: 115,
      type: "date",
      readonly: true,
      sortable: true,
    },
    {
      id: "status",
      prop: "status",
      header: m.dashboard_column_status(),
      width: 110,
      type: "badge",
      readonly: true,
      sortable: true,
    },
    {
      id: "actions",
      prop: "actions",
      type: "action",
      header: m.dashboard_column_action(),
      pin: "right",
      width: 100,
      readonly: true,
      sortable: false,
      meta: {
        items: [
          {
            id: "edit",
            icon: "Pencil",
            label: m.dashboard_edit_key(),
            visible: (row: DashboardRecord) =>
              ["generated", "issued"].includes(text(row.status)),
          },
          {
            id: "revoke",
            icon: "Trash2",
            label: m.dashboard_revoke_key(),
            variant: "destructive",
            visible: (row: DashboardRecord) =>
              ["generated", "issued"].includes(text(row.status)),
          },
        ],
      },
    },
  ] satisfies GridColumnDef[];
});
const pageTitle = $derived.by(() => {
  dashboard.state.locale.current;
  return m.dashboard_application_keys();
});
const isPending = $derived(keyQuery.isPending);
const keyOptionsLoading = $derived(keyOptionsQuery.isLoading);
const customersLoading = $derived(customersQuery.isLoading);
const optionsLoading = $derived(
  (formMode === "create" && keyOptionsLoading) || customersLoading,
);
const errorMessage = $derived(
  keyQuery.error instanceof Error
    ? keyQuery.error.message
    : keyQuery.isError
      ? m.dashboard_keys_load_error()
      : "",
);
const customerItems = $derived(
  customers
    .filter((customer) => text(customer.status).toLowerCase() === "active")
    .map((customer) => ({
      value: text(customer.id),
      label: text(customer.name),
    })),
);
const editionItems = $derived(
  (options?.editions ?? []).map((edition) => ({
    value: edition.id,
    label: edition.name,
  })),
);
const planItems = $derived(
  (options?.plans ?? []).map((plan) => ({
    value: plan.id,
    label: plan.name,
    edition_id: plan.edition_id,
  })),
);
let initialFormValues = $state<Partial<ApplicationKeyFormValues>>({});
let generatedKeys = $state<GeneratedKeyResponse[]>([]);
let generatedDialogOpen = $state(false);
let revokeTarget = $state<DashboardRecord | null>(null);
let revokeDialogOpen = $state(false);

function text(value: unknown): string {
  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : "";
}

function formatDate(value: unknown): string {
  const timestamp = text(value);
  if (!timestamp) return m.dashboard_never();
  const date = new Date(timestamp);
  const locale = dashboard.state.locale.current === "ar" ? "ar" : "en-US";
  return Number.isNaN(date.getTime())
    ? timestamp
    : date.toLocaleDateString(locale, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function formatCell(row: DashboardRecord, column: GridColumnDef): string {
  const value = column.accessor?.(row) ?? row[column.id ?? ""];
  if (column.id === "key_type") {
    return value === "customer_bound"
      ? m.dashboard_customer_bound_key()
      : m.dashboard_redeemable_key();
  }
  if (column.id === "status") {
    return translateStatus(text(value), dashboard.state.locale.current);
  }
  if (column.type === "date") return formatDate(value);
  return text(value) || "—";
}

function resetForm(): void {
  showForm = false;
  formMode = "create";
  editingKeyId = "";
  initialFormValues = {};
}

function startCreate(): void {
  resetForm();
  initialFormValues = {
    mode: "create",
    application_id: applicationId,
    key_type: "redeemable",
  };
  showForm = true;
}

function startEdit(key: DashboardRecord): void {
  formMode = "edit";
  editingKeyId = text(key.id);
  initialFormValues = {
    mode: "edit",
    application_id: applicationId,
    key_type: text(key.issued_to_customer_id) ? "customer_bound" : "redeemable",
    issued_to_customer_id: text(key.issued_to_customer_id),
    edition_id: text(key.edition_id),
    plan_id: text(key.plan_id),
    expires_at: toLocalDateTime(text(key.expires_at)),
  };
  showForm = true;
}

function toLocalDateTime(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60_000,
  );
  return localDate.toISOString().slice(0, 16);
}

async function submitKey(values: ApplicationKeyFormValues): Promise<void> {
  if (values.mode === "create") {
    const quantity = values.quantity ?? 1;
    const baseInput = {
      edition_id: values.edition_id || undefined,
      plan_id: values.plan_id || undefined,
      issued_to_customer_id:
        values.key_type === "customer_bound"
          ? values.issued_to_customer_id
          : undefined,
      validity_days: values.validity_days,
      license_validity_days: values.license_validity_days,
    };
    if (quantity > 1) {
      generatedKeys = await generateBatchMutation.mutateAsync({
        ...baseInput,
        quantity,
      });
    } else {
      const result = await generateMutation.mutateAsync(baseInput);
      generatedKeys = [result];
    }
    generatedDialogOpen = true;
    return;
  }

  await updateMutation.mutateAsync({
    id: editingKeyId,
    input: {
      issued_to_customer_id: values.issued_to_customer_id || undefined,
      expires_at: values.expires_at
        ? new Date(values.expires_at).toISOString()
        : undefined,
    },
  });
}

function handleGridAction(event: GridActionEvent): void {
  if (event.actionId === "edit" || event.actionId === "dblclick")
    startEdit(event.row);
  if (event.actionId === "revoke") {
    revokeTarget = event.row;
    revokeDialogOpen = true;
  }
}

async function revokeKey(reason: string): Promise<void> {
  const id = text(revokeTarget?.id);
  if (!id) throw new Error(m.dashboard_key_options_error());
  await revokeMutation.mutateAsync({ id, input: { reason } });
}

function closeRevokeDialog(): void {
  revokeDialogOpen = false;
  revokeTarget = null;
}

function closeGeneratedDialog(): void {
  generatedDialogOpen = false;
  generatedKeys = [];
}

async function refresh(): Promise<void> {
  await keyQuery.refetch();
}

function exportCsv(): void {
  const columns = gridColumns.filter((column) => column.type !== "action");
  const records = [
    columns.map((column) => text(column.header)),
    ...filteredRows.map((row) =>
      columns.map((column) => formatCell(row, column)),
    ),
  ];
  const csv = `\uFEFF${records
    .map((record) => record.map(escapeCsvValue).join(","))
    .join("\r\n")}`;
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "application-keys.csv";
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function escapeCsvValue(value: string): string {
  const safeValue = /^[\t\r ]*[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safeValue.replace(/"/g, '""')}"`;
}
</script>

<svelte:head>
  <title>{pageTitle} · Mulverse</title>
</svelte:head>

<section class="mb-5 flex items-center justify-between gap-4 max-[760px]:mb-4 max-[600px]:flex-col max-[600px]:items-stretch">
  <h1 class="m-0 text-[23px] font-semibold leading-[1.25] tracking-[-0.035em] max-[760px]:text-[21px] rtl:tracking-normal">{pageTitle}</h1>
  <div class="flex shrink-0 items-center gap-2 max-[600px]:flex-wrap">
    <Button onclick={startCreate}><Plus size={15} />{m.dashboard_create_key()}</Button>
    <Button variant="outline" size="sm" loading={isFetching} loadingLabel={m.dashboard_refreshing()} onclick={refresh}><RefreshCw size={14} />{m.dashboard_refresh()}</Button>
    <Button variant="outline" size="sm" disabled={filteredRows.length === 0} onclick={exportCsv}><Download size={14} />{m.dashboard_export_csv()}</Button>
  </div>
</section>

<GeneratedKeysDialog
  bind:open={generatedDialogOpen}
  keys={generatedKeys}
  locale={dashboard.state.locale.current}
  onNotify={dashboard.notify}
  onClose={closeGeneratedDialog}
/>

<ApplicationKeySheet
  bind:open={showForm}
  {applicationId}
  mode={formMode}
  customers={customerItems}
  editions={editionItems}
  plans={planItems}
  loadingOptions={optionsLoading}
  optionsError={(formMode === 'create' && keyOptionsQuery.isError) || customersQuery.isError}
  initialValues={initialFormValues}
  onSubmit={submitKey}
  onClose={resetForm}
/>

{#if isPending}
  <div class="grid gap-2 py-1" aria-label={m.dashboard_refreshing()}>
    {#each [1, 2, 3, 4] as row (row)}
      <div class="grid h-11 grid-cols-4 gap-3 rounded-md border border-border bg-card px-3 py-3 md:grid-cols-7">
        {#each [1, 2, 3, 4, 5, 6, 7] as cell (cell)}<div class="h-4 animate-pulse rounded bg-muted"></div>{/each}
      </div>
    {/each}
  </div>
{:else if errorMessage}
  <div class="flex items-center gap-2.5 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-[11px] text-xs text-destructive" role="alert">
    <CircleAlert size={16} class="shrink-0" />{errorMessage}
    <Button class="ms-auto" variant="outline" size="sm" onclick={refresh}>{m.dashboard_retry()}</Button>
  </div>
{:else if filteredRows.length === 0}
  <Card class="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-lg border-dashed bg-card p-6 text-center">
    <span class="grid size-10 place-items-center rounded-lg border border-border bg-background text-muted-foreground"><KeyRound size={19} /></span>
    <CardTitle class="text-sm">{rows.length ? m.dashboard_no_matching_records() : m.dashboard_no_title_yet({ title: pageTitle.toLowerCase() })}</CardTitle>
    {#if rows.length}<p class="m-0 text-xs text-muted-foreground">{m.dashboard_try_changing_search()}</p>{:else}<Button class="mt-2" onclick={startCreate}><Plus size={14} />{m.dashboard_create_key()}</Button>{/if}
  </Card>
{:else}
  <Card class="gap-0 overflow-hidden rounded-lg border-border bg-card p-0">
    <SvelteGrid
      columns={gridColumns}
      source={filteredRows}
      rowIdKey="id"
      height="min(74vh, calc(100dvh - 180px), 780px)"
      autoFit={true}
      toolbar={false}
      rtl={dashboard.state.locale.current === 'ar'}
      readonly
      showSearch={false}
      showFilterButton={false}
      onaction={handleGridAction}
    />
  </Card>
{/if}

<RevokeApplicationKeyDialog
  bind:open={revokeDialogOpen}
  pending={revokeMutation.isPending}
  onSubmit={revokeKey}
  onClose={closeRevokeDialog}
/>
