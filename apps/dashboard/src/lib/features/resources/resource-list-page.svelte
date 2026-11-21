<script lang="ts">
  import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
  import { CircleAlert, ClipboardList, Download, Plus, RefreshCw, Users } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardTitle } from '@mulverse/ui/components/ui/card';
  import { SvelteGrid, type GridColumnDef, type GridRowsChangeEvent } from '@mulverse/svelte-grid';
  import { m } from '#lib/paraglide/messages.js';
  import { translateStatus } from '#lib/localization.js';
  import {
    resourceQueryOptions,
    updateResourceCellMutationOptions,
    type DashboardRecord,
    type DashboardResource,
  } from '#lib/queries.js';
  import { DASHBOARD_CONTEXT, type DashboardContext, type CreateKind } from '#lib/core/dashboard-context.js';
  import { getContext } from 'svelte';

  type Column = {
    key: string;
    label: string;
    date?: boolean;
    status?: boolean;
    id?: boolean;
    person?: boolean;
  };
  type Props = {
    title: string;
    description: string;
    resource: DashboardResource;
    columns: Column[];
    applicationId?: string;
    instanceId?: string;
    createKind?: CreateKind;
  };

  let {
    title,
    description,
    resource,
    columns,
    applicationId = '',
    instanceId = '',
    createKind,
  }: Props = $props();
  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const queryClient = useQueryClient();
  const resourceQuery = createQuery(() => resourceQueryOptions(resource, applicationId, instanceId));
  const updateMutation = createMutation(() =>
    updateResourceCellMutationOptions(queryClient, resource, applicationId),
  );
  const rows = $derived(resourceQuery.data ?? []);
  const loading = $derived(resourceQuery.isPending);
  const error = $derived(
    resourceQuery.error instanceof Error
      ? resourceQuery.error.message
      : resourceQuery.isError ? `Could not load ${title.toLowerCase()}.` : '',
  );
  let savingChanges = $state(false);

  const visibleRows = $derived(rows.filter((row) => {
    const query = dashboard.state.searchQuery.trim().toLowerCase();
    const matchesSearch = !query || Object.values(row).some((value) => String(value ?? '').toLowerCase().includes(query));
    return matchesSearch;
  }));
  const pageCopy = $derived.by(() => {
    dashboard.state.locale.current;
    const pageTitle = resource === 'customers'
      ? m.dashboard_customers()
      : resource === 'departments'
        ? m.dashboard_departments()
        : resource === 'employees' || resource === 'company'
          ? m.dashboard_employees()
          : resource === 'users'
            ? m.dashboard_platform_users()
            : resource === 'audit'
              ? m.dashboard_audit_log()
              : resource === 'trials'
                ? m.dashboard_trials()
                : resource === 'plans'
                  ? m.dashboard_plans()
                  : resource === 'licenses'
                    ? m.dashboard_licenses()
                    : resource === 'keys'
                      ? m.dashboard_application_keys()
                      : resource === 'releases'
                        ? m.dashboard_releases()
                        : title;
    const descriptionText = resource === 'customers'
      ? applicationId ? m.dashboard_application_customers_intro() : m.dashboard_customers_intro()
      : resource === 'departments'
        ? m.dashboard_departments_intro()
        : resource === 'employees' || resource === 'company'
          ? m.dashboard_employees_intro()
          : resource === 'users'
            ? m.dashboard_users_intro()
            : resource === 'audit'
              ? m.dashboard_audit_intro()
              : resource === 'trials'
                ? m.dashboard_trials_intro()
                : resource === 'plans'
                  ? m.dashboard_plans_intro()
                  : resource === 'licenses'
                    ? m.dashboard_licenses_intro()
                    : resource === 'keys'
                      ? m.dashboard_keys_intro()
                      : resource === 'releases'
                        ? m.dashboard_releases_intro()
                        : description;
    return {
      title: pageTitle,
      description: descriptionText,
      columns: columns.map((column) => ({ ...column, label: translateColumn(column.label) })),
      noMatches: m.dashboard_no_matching_records(),
      noData: m.dashboard_no_title_yet({ title: pageTitle.toLowerCase() }),
      noMatchesDescription: m.dashboard_try_changing_search(),
      noDataDescription: m.dashboard_records_will_appear(),
      addCustomer: m.dashboard_add_customer(),
      createApplication: m.dashboard_create_application(),
      refresh: m.dashboard_refresh(),
      refreshing: m.dashboard_refreshing(),
      export: m.dashboard_export_csv(),
      statusUnknown: m.dashboard_status_unknown(),
      rowChangesNotSupported: m.dashboard_grid_row_changes_not_supported(),
      retry: m.dashboard_retry(),
    };
  });

  const gridColumns = $derived<GridColumnDef[]>(pageCopy.columns.map((column) => ({
    id: column.key,
    prop: column.key,
    header: column.label,
    width: column.id ? 170 : column.person ? 190 : column.date ? 150 : 135,
    type: column.status ? 'badge' : column.date ? 'date' : 'text',
    readonly: !isEditableField(resource, applicationId, column.key),
    sortable: true,
    cellClass: column.id ? 'font-mono text-muted-foreground' : undefined,
    accessor: column.person
      ? (row) => [textValue(row.first_name), textValue(row.last_name)].filter(Boolean).join(' ') || textValue(row[column.key])
      : undefined,
  })));
  const hasEditableColumns = $derived(gridColumns.some((column) => !column.readonly));

  function isEditableField(resource: DashboardResource, applicationId: string, field: string): boolean {
    if (resource === 'customers') return !applicationId && (field === 'name' || field === 'slug');
    return resource === 'plans' && field === 'name';
  }

  function textValue(value: unknown): string {
    return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  }

  function translateColumn(label: string): string {
    const translated: Record<string, string> = {
      Name: m.dashboard_column_name(),
      Customer: m.dashboard_column_customer(),
      Slug: m.dashboard_column_slug(),
      Added: m.dashboard_column_added(),
      Status: m.dashboard_column_status(),
      Action: m.dashboard_column_action(),
      Event: m.dashboard_column_event(),
      Resource: m.dashboard_column_resource(),
      Actor: m.dashboard_column_actor(),
      Date: m.dashboard_column_date(),
      Device: m.dashboard_column_device(),
      Platform: m.dashboard_column_platform(),
      Started: m.dashboard_column_started(),
      Expires: m.dashboard_column_expires(),
      Plan: m.dashboard_column_plan(),
      Identifier: m.dashboard_column_identifier(),
      Order: m.dashboard_column_order(),
      'License ID': m.dashboard_column_license_id(),
      Issued: m.dashboard_column_issued(),
      'Valid until': m.dashboard_column_valid_until(),
      Key: m.dashboard_column_key(),
      Type: m.dashboard_column_type(),
      Created: m.dashboard_column_created(),
      Revoked: m.dashboard_column_revoked(),
      Version: m.dashboard_column_version(),
      Channel: m.dashboard_column_channel(),
      Published: m.dashboard_column_published(),
      Department: m.dashboard_column_department(),
      Code: m.dashboard_column_code(),
      Description: m.dashboard_column_description(),
      'Work email': m.dashboard_column_work_email(),
      Role: m.dashboard_column_role(),
      Hired: m.dashboard_column_hired(),
      Joined: m.dashboard_column_joined(),
      Email: m.dashboard_column_email(),
    };
    return translated[label] ?? label;
  }

  function formatDate(value: unknown): string {
    if (typeof value !== 'string' || !value) return '—';
    const date = new Date(value);
    const locale = dashboard.state.locale.current === 'ar' ? 'ar' : 'en-US';
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function formatGridCell(row: DashboardRecord, column: GridColumnDef): string {
    const value = row[column.id ?? ''];
    if (column.type === 'date') return formatDate(value);
    if (column.type === 'badge') {
      return textValue(value) ? translateStatus(textValue(value), dashboard.state.locale.current) : pageCopy.statusUnknown;
    }
    const cellValue = column.accessor ? column.accessor(row) : value;
    return textValue(cellValue) || '—';
  }

  function handleGridRowsChange(event: GridRowsChangeEvent): void {
    void persistGridRowsChange(event);
  }

  async function persistGridRowsChange(event: GridRowsChangeEvent): Promise<void> {
    if (savingChanges) {
      dashboard.notify(pageCopy.rowChangesNotSupported, 'error');
      await refresh();
      return;
    }

    if (!['edit', 'paste', 'cut', 'delete', 'fill-down', 'fill-right'].includes(event.action)) {
      dashboard.notify(pageCopy.rowChangesNotSupported, 'error');
      await refresh();
      return;
    }

    savingChanges = true;
    try {
      for (const changedRow of event.changedRows) {
        const id = textValue(changedRow.id);
        const original = rows.find((row) => textValue(row.id) === id);
        if (!id || !original) throw new Error('Cannot save a record without a valid ID.');

        for (const column of gridColumns) {
          if (column.readonly || !column.id) continue;
          const value = changedRow[column.id];
          if (Object.is(original[column.id], value)) continue;
          await updateMutation.mutateAsync({ id, field: column.id, value });
        }
      }
      await refresh();
    } catch (reason) {
      dashboard.notify(reason instanceof Error ? reason.message : 'Could not save this change.', 'error');
      await refresh();
    } finally {
      savingChanges = false;
    }
  }

  async function refresh(): Promise<void> {
    await resourceQuery.refetch();
  }

  function exportCsv(): void {
    const records = [
      pageCopy.columns.map((column) => column.label),
      ...visibleRows.map((row) =>
        gridColumns.map((column) => formatGridCell(row, column)),
      ),
    ];
    const csv = `\uFEFF${records
      .map((record) => record.map(escapeCsvValue).join(','))
      .join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${resource}.csv`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  function escapeCsvValue(value: string): string {
    const safeValue = /^[\t\r ]*[=+\-@]/.test(value) ? `'${value}` : value;
    return `"${safeValue.replaceAll('"', '""')}"`;
  }
</script>

<svelte:head>
  <title>{pageCopy.title} · Mulverse</title>
  <meta name="description" content={pageCopy.description} />
</svelte:head>

<section class="mb-5 flex items-center justify-between gap-4 max-[811px]:mb-4 max-[600px]:flex-col max-[600px]:items-stretch">
  <div>
    <h1 class="m-0 text-[23px] font-semibold leading-[1.25] tracking-[-0.035em] max-[760px]:text-[21px] rtl:tracking-normal">{pageCopy.title}</h1>
  </div>
  <div class="flex shrink-0 items-center gap-2 max-[600px]:flex-wrap">
    {#if createKind}<Button class="shrink-0" onclick={() => dashboard.openCreate(createKind)}><Plus size={15} />{createKind === 'applications' ? pageCopy.createApplication : pageCopy.addCustomer}</Button>{/if}
    <Button variant="outline" size="sm" loading={resourceQuery.isFetching} loadingLabel={pageCopy.refreshing} onclick={refresh}><RefreshCw size={14} />{pageCopy.refresh}</Button>
    <Button variant="outline" size="sm" disabled={visibleRows.length === 0} onclick={exportCsv}><Download size={14} />{pageCopy.export}</Button>
  </div>
</section>

{#if loading}
  <div class="grid gap-[9px] py-2" aria-label={pageCopy.refreshing}>{#each [1, 2, 3] as item (item)}<Card class="h-[50px] animate-pulse rounded-md border-border bg-gradient-to-r from-card via-background to-card" />{/each}</div>
{:else if error}
  <div class="flex items-center gap-2.5 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-[11px] text-[11px] text-destructive" role="alert"><CircleAlert size={16} class="shrink-0" />{error}<Button class="ms-auto" variant="outline" size="sm" onclick={refresh}>{pageCopy.retry}</Button></div>
{:else if visibleRows.length === 0}
  <Card class="flex min-h-[260px] flex-col items-center justify-center gap-0 rounded-lg border-dashed bg-card p-[30px] text-center">
    <span class="grid size-[42px] place-items-center rounded-lg border border-border bg-background text-muted-foreground">{#if resource === 'users' || resource === 'employees' || resource === 'company'}<Users size={21} />{:else}<ClipboardList size={21} />{/if}</span>
    <CardTitle class="mt-3.5 mb-1 text-[13px] font-semibold">{rows.length ? pageCopy.noMatches : pageCopy.noData}</CardTitle>
    <p class="mb-4 text-[11px] text-muted-foreground">{rows.length ? pageCopy.noMatchesDescription : pageCopy.noDataDescription}</p>
    {#if createKind && !rows.length}<Button onclick={() => dashboard.openCreate(createKind)}><Plus size={15} />{createKind === 'applications' ? pageCopy.createApplication : pageCopy.addCustomer}</Button>{/if}
  </Card>
{:else}
  <Card class="gap-0 overflow-hidden rounded-b-lg border-border bg-card p-0">
    <SvelteGrid
      columns={gridColumns}
      source={visibleRows}
      rowIdKey="id"
      height="min(64vh, calc(100dvh - 300px), 620px)"
      toolbar={false}
      rtl={dashboard.state.locale.current === 'ar'}
      readonly={!hasEditableColumns || savingChanges}
      showSearch={false}
      showFilterButton={false}
      allowRowMutation={false}
      onbeforeedit={() => !savingChanges}
      onrowschange={handleGridRowsChange}
      formatCellValue={formatGridCell}
    />
  </Card>
{/if}
