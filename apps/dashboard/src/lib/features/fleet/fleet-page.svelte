<script lang="ts">
import { page } from "$app/state";
import { createQuery } from "@tanstack/svelte-query";
import { Building2, Download, Globe, RefreshCw, X } from "@lucide/svelte";
import {
  SvelteGrid,
  downloadText,
  exportRows,
  type GridActionEvent,
  type GridColumnDef,
} from "@mulverse/svelte-grid";
import { Button } from "@mulverse/ui/components/ui/button";
import { Card, CardTitle } from "@mulverse/ui/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@mulverse/ui/components/ui/select";
import { getContext } from "svelte";
import { fromStore } from "svelte/store";
import WorldMap from "#lib/components/world-map.svelte";
import { auth } from "#lib/core/auth.js";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
} from "#lib/core/dashboard-context.js";
import FleetCustomerSheet from "#lib/features/fleet/fleet-customer-sheet.svelte";
import { resolveCustomerGeo } from "#lib/geo/world-data.js";
import { m } from "#lib/paraglide/messages.js";
import {
  fleetOverviewQueryOptions,
  type FleetCustomerItem,
} from "#lib/queries.js";

const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
const authState = fromStore(auth);

const locale = $derived(dashboard.state.locale.current);
const token = $derived(authState.current.token);

let selectedAppId = $state("");
let updateFilter = $state<"all" | "outdated" | "up_to_date" | "unknown">("all");
let licenseFilter = $state<"all" | "licensed" | "trial" | "none">("all");
let institutionFilter = $state<string>("all");
let attentionFilter = $state<"all" | "expiring" | "stale">("all");
let selectedCustomer = $state<FleetCustomerItem | null>(null);
let detailOpen = $state(false);
let selectedCountry = $state(
  page.url.searchParams.get("country")?.toUpperCase() ?? "",
);
let showMap = $state(true);

const fleetQuery = createQuery(() =>
  fleetOverviewQueryOptions(token, selectedAppId || undefined),
);

const data = $derived(fleetQuery.data);
const applications = $derived(data?.applications ?? []);
const items = $derived(data?.items ?? []);

const institutionTypes = $derived.by(() => {
  const set = new Set<string>();
  for (const item of items) {
    if (item.institution_type) set.add(item.institution_type);
  }
  return Array.from(set).sort();
});

const visibleItems = $derived.by(() => {
  const q = dashboard.state.searchQuery.trim().toLowerCase();
  const now = Date.now();
  const soonMs = 30 * 24 * 60 * 60 * 1000;

  return items.filter((item) => {
    if (updateFilter !== "all" && item.update_status !== updateFilter) {
      return false;
    }
    if (licenseFilter !== "all" && item.license_kind !== licenseFilter) {
      return false;
    }
    if (
      institutionFilter !== "all" &&
      item.institution_type !== institutionFilter
    ) {
      return false;
    }
    if (attentionFilter === "expiring") {
      if (!item.valid_until) return false;
      if (new Date(item.valid_until).getTime() - now > soonMs) return false;
    } else if (attentionFilter === "stale") {
      if (
        item.days_since_last_seen === null ||
        item.days_since_last_seen === undefined ||
        item.days_since_last_seen < 7
      ) {
        return false;
      }
    }
    if (selectedCountry) {
      const geo = resolveCustomerGeo(
        item.country_code,
        item.country_name,
        item.city,
      );
      if (!geo || geo.code !== selectedCountry) return false;
    }
    if (q) {
      const haystack = [
        item.customer_name,
        item.customer_name_ar,
        item.customer_slug,
        item.institution_type,
        item.city,
        item.region_name,
        item.country_name,
        item.admin_name,
        item.admin_email,
        item.admin_phone,
        item.current_version,
        item.latest_version,
        item.application_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
});

function formatInstitutionType(raw: string | null | undefined): string {
  if (!raw) return "—";
  switch (raw) {
    case "k12":
      return m.dashboard_fleet_inst_k12();
    case "university":
      return m.dashboard_fleet_inst_university();
    case "vocational":
      return m.dashboard_fleet_inst_vocational();
    case "language_center":
      return m.dashboard_fleet_inst_language_center();
    case "training_center":
      return m.dashboard_fleet_inst_training_center();
    case "educational_center":
      return m.dashboard_fleet_inst_educational_center();
    default:
      return raw.replace(/_/g, " ");
  }
}

function updateStatusLabel(status: string): string {
  if (status === "outdated") return m.dashboard_fleet_status_outdated();
  if (status === "up_to_date") return m.dashboard_fleet_status_up_to_date();
  return m.dashboard_fleet_status_unknown();
}

function licenseKindLabel(kind: string): string {
  if (kind === "licensed") return m.dashboard_fleet_license_licensed();
  if (kind === "trial") return m.dashboard_fleet_license_trial();
  return m.dashboard_fleet_license_none();
}

const columns = $derived<GridColumnDef[]>([
  {
    id: "customer_name",
    prop: "customer_name",
    header: m.dashboard_fleet_col_organization(),
    pin: "colPinStart" as const,
    width: 220,
    sortable: true,
    readonly: true,
    accessor: (row) => {
      const r = row as unknown as FleetCustomerItem;
      return locale === "ar" && r.customer_name_ar
        ? r.customer_name_ar
        : r.customer_name;
    },
  },
  {
    id: "institution_type",
    prop: "institution_type",
    header: m.dashboard_fleet_institution_type(),
    width: 150,
    sortable: true,
    readonly: true,
    accessor: (row) =>
      formatInstitutionType(
        (row as unknown as FleetCustomerItem).institution_type,
      ),
  },
  {
    id: "location",
    prop: "city",
    header: m.dashboard_fleet_location(),
    width: 170,
    sortable: true,
    readonly: true,
    accessor: (row) => {
      const r = row as unknown as FleetCustomerItem;
      return (
        [r.city, r.country_name].filter(Boolean).join(", ") ||
        r.country_code ||
        "—"
      );
    },
  },
  {
    id: "admin_name",
    prop: "admin_name",
    header: m.dashboard_fleet_name(),
    width: 160,
    sortable: true,
    readonly: true,
    accessor: (row) => (row as unknown as FleetCustomerItem).admin_name ?? "—",
  },
  {
    id: "admin_phone",
    prop: "admin_phone",
    header: m.dashboard_fleet_phone(),
    width: 145,
    sortable: true,
    readonly: true,
    accessor: (row) => (row as unknown as FleetCustomerItem).admin_phone ?? "—",
  },
  {
    id: "admin_email",
    prop: "admin_email",
    header: m.dashboard_fleet_email(),
    width: 190,
    sortable: true,
    readonly: true,
    accessor: (row) => (row as unknown as FleetCustomerItem).admin_email ?? "—",
  },
  {
    id: "current_version",
    prop: "current_version",
    header: m.dashboard_fleet_current_version(),
    width: 120,
    sortable: true,
    readonly: true,
    accessor: (row) =>
      (row as unknown as FleetCustomerItem).current_version ?? "—",
  },
  {
    id: "update_status",
    prop: "update_status",
    header: m.dashboard_fleet_col_version(),
    width: 130,
    type: "badge",
    sortable: true,
    readonly: true,
    accessor: (row) =>
      updateStatusLabel((row as unknown as FleetCustomerItem).update_status),
  },
  {
    id: "license_kind",
    prop: "license_kind",
    header: m.dashboard_fleet_col_license(),
    width: 120,
    type: "badge",
    sortable: true,
    readonly: true,
    accessor: (row) =>
      licenseKindLabel((row as unknown as FleetCustomerItem).license_kind),
  },
  {
    id: "valid_until",
    prop: "valid_until",
    header: m.dashboard_fleet_valid_until(),
    width: 135,
    type: "date",
    sortable: true,
    readonly: true,
  },
  {
    id: "last_seen_at",
    prop: "last_seen_at",
    header: m.dashboard_fleet_col_last_seen(),
    width: 135,
    type: "date",
    sortable: true,
    readonly: true,
  },
  {
    id: "actions",
    prop: "actions",
    header: m.dashboard_column_action(),
    pin: "right" as const,
    width: 80,
    type: "action",
    readonly: true,
    sortable: false,
    meta: {
      items: [
        {
          id: "details",
          icon: "Eye",
          label: m.dashboard_view_details(),
          variant: "ghost" as const,
        },
      ],
    },
  },
]);

const loading = $derived(fleetQuery.isPending);
const error = $derived(
  fleetQuery.error instanceof Error
    ? fleetQuery.error.message
    : fleetQuery.isError
      ? m.dashboard_action_failed()
      : "",
);

function exportCsv(): void {
  const csv = exportRows(
    visibleItems as unknown as Record<string, unknown>[],
    columns,
    {
      format: "csv",
      scope: "all",
    },
  );
  downloadText("fleet.csv", csv, "text/csv;charset=utf-8");
}

function handleAction(event: GridActionEvent): void {
  const id = String(event.row.customer_id ?? "");
  if (!id) return;
  if (event.actionId === "details" || event.actionId === "dblclick") {
    const match = visibleItems.find((item) => item.customer_id === id);
    if (match) {
      selectedCustomer = match;
      detailOpen = true;
    }
  }
}

function resetFilters() {
  selectedAppId = "";
  updateFilter = "all";
  licenseFilter = "all";
  institutionFilter = "all";
  attentionFilter = "all";
}

const hasActiveFilter = $derived(
  Boolean(selectedAppId) ||
    updateFilter !== "all" ||
    licenseFilter !== "all" ||
    institutionFilter !== "all" ||
    attentionFilter !== "all",
);

const appSelectItems = $derived([
  { value: "", label: m.dashboard_fleet_all_apps() },
  ...applications.map((a) => ({ value: a.id, label: a.name })),
]);

const updateSelectItems = $derived([
  { value: "all", label: m.dashboard_fleet_all_versions() },
  { value: "outdated", label: m.dashboard_fleet_outdated_only() },
  { value: "up_to_date", label: m.dashboard_fleet_up_to_date_only() },
  { value: "unknown", label: m.dashboard_fleet_unknown_version() },
]);

const licenseSelectItems = $derived([
  { value: "all", label: m.dashboard_fleet_all_licenses() },
  { value: "licensed", label: m.dashboard_fleet_license_licensed() },
  { value: "trial", label: m.dashboard_fleet_license_trial() },
  { value: "none", label: m.dashboard_fleet_license_none() },
]);

const institutionSelectItems = $derived([
  { value: "all", label: m.dashboard_fleet_all_org_types() },
  ...institutionTypes.map((inst) => ({
    value: inst,
    label: formatInstitutionType(inst),
  })),
]);

const attentionSelectItems = $derived([
  { value: "all", label: m.dashboard_fleet_any_activity() },
  { value: "expiring", label: m.dashboard_fleet_expiring_soon() },
  { value: "stale", label: m.dashboard_fleet_offline_stale() },
]);
</script>

<svelte:head>
  <title>{m.dashboard_fleet_nav()} · Mulverse</title>
</svelte:head>

<section class="mb-4 flex flex-wrap items-center justify-end gap-2">
  <div class="flex flex-wrap items-center gap-2">
    {#if applications.length > 1}
      <Select
        type="single"
        items={appSelectItems}
        value={selectedAppId}
        onValueChange={(v) => (selectedAppId = v)}
      >
        <SelectTrigger class="h-8 min-w-[140px] text-xs">
          {appSelectItems.find((i) => i.value === selectedAppId)?.label ??
            m.dashboard_fleet_all_apps()}
        </SelectTrigger>
        <SelectContent>
          {#each appSelectItems as opt (opt.value)}
            <SelectItem value={opt.value} label={opt.label} />
          {/each}
        </SelectContent>
      </Select>
    {/if}

    <Select
      type="single"
      items={updateSelectItems}
      value={updateFilter}
      onValueChange={(v) =>
        (updateFilter = v as "all" | "outdated" | "up_to_date" | "unknown")}
    >
      <SelectTrigger class="h-8 min-w-[130px] text-xs">
        {updateSelectItems.find((i) => i.value === updateFilter)?.label ??
          m.dashboard_fleet_all_versions()}
      </SelectTrigger>
      <SelectContent>
        {#each updateSelectItems as opt (opt.value)}
          <SelectItem value={opt.value} label={opt.label} />
        {/each}
      </SelectContent>
    </Select>

    <Select
      type="single"
      items={licenseSelectItems}
      value={licenseFilter}
      onValueChange={(v) =>
        (licenseFilter = v as "all" | "licensed" | "trial" | "none")}
    >
      <SelectTrigger class="h-8 min-w-[120px] text-xs">
        {licenseSelectItems.find((i) => i.value === licenseFilter)?.label ??
          m.dashboard_fleet_all_licenses()}
      </SelectTrigger>
      <SelectContent>
        {#each licenseSelectItems as opt (opt.value)}
          <SelectItem value={opt.value} label={opt.label} />
        {/each}
      </SelectContent>
    </Select>

    {#if institutionTypes.length > 0}
      <Select
        type="single"
        items={institutionSelectItems}
        value={institutionFilter}
        onValueChange={(v) => (institutionFilter = v)}
      >
        <SelectTrigger class="h-8 min-w-[130px] text-xs">
          {institutionSelectItems.find((i) => i.value === institutionFilter)
            ?.label ?? m.dashboard_fleet_all_org_types()}
        </SelectTrigger>
        <SelectContent>
          {#each institutionSelectItems as opt (opt.value)}
            <SelectItem value={opt.value} label={opt.label} />
          {/each}
        </SelectContent>
      </Select>
    {/if}

    <Select
      type="single"
      items={attentionSelectItems}
      value={attentionFilter}
      onValueChange={(v) =>
        (attentionFilter = v as "all" | "expiring" | "stale")}
    >
      <SelectTrigger class="h-8 min-w-[130px] text-xs">
        {attentionSelectItems.find((i) => i.value === attentionFilter)?.label ??
          m.dashboard_fleet_any_activity()}
      </SelectTrigger>
      <SelectContent>
        {#each attentionSelectItems as opt (opt.value)}
          <SelectItem value={opt.value} label={opt.label} />
        {/each}
      </SelectContent>
    </Select>

    {#if hasActiveFilter}
      <Button variant="ghost" size="sm" onclick={resetFilters}>
        <X size={14} />
        {m.dashboard_fleet_reset()}
      </Button>
    {/if}

    <Button
      variant={showMap ? "secondary" : "outline"}
      size="sm"
      onclick={() => (showMap = !showMap)}
    >
      <Globe size={14} />
      {m.dashboard_world_map_toggle()}
    </Button>
    <Button
      variant="outline"
      size="sm"
      onclick={exportCsv}
      disabled={visibleItems.length === 0}
    >
      <Download size={14} />
      {m.dashboard_export_csv()}
    </Button>
    <Button
      variant="outline"
      size="sm"
      onclick={() => fleetQuery.refetch()}
      loading={fleetQuery.isFetching}
    >
      {#if !fleetQuery.isFetching}<RefreshCw size={14} />{/if}
      {m.dashboard_refresh()}
    </Button>
  </div>
</section>

{#if error}
  <div
    class="mb-4 flex items-center gap-2.5 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-xs text-destructive"
    role="alert"
  >
    <span>{error}</span>
    <Button
      class="ms-auto"
      variant="outline"
      size="sm"
      onclick={() => fleetQuery.refetch()}
    >
      {m.dashboard_retry()}
    </Button>
  </div>
{:else if !loading && visibleItems.length === 0}
  <Card
    class="flex min-h-[240px] flex-col items-center justify-center gap-2 border-dashed bg-card p-8 text-center"
  >
    <span
      class="grid size-10 place-items-center rounded-lg border border-border bg-background text-muted-foreground"
    >
      <Building2 size={20} />
    </span>
    <CardTitle class="text-sm font-semibold">
      {m.dashboard_no_matching_records()}
    </CardTitle>
  </Card>
{:else}
  {#if showMap}
    <div class="mb-5">
      <WorldMap
        {items}
        {locale}
        {selectedCountry}
        onSelectCountry={(code) => (selectedCountry = code)}
        {loading}
      />
    </div>
  {/if}
  <SvelteGrid
    source={visibleItems as unknown as Record<string, unknown>[]}
    {columns}
    {loading}
    height="min(74vh, calc(100dvh - 180px), 780px)"
    autoFit={true}
    rtl={locale === "ar"}
    onaction={handleAction}
  />
{/if}

{#if selectedCustomer}
  <FleetCustomerSheet
    bind:open={detailOpen}
    customer={selectedCustomer}
    {locale}
    onClose={() => {
      detailOpen = false;
      selectedCustomer = null;
    }}
  />
{/if}
