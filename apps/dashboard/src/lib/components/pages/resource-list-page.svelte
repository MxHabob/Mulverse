<script lang="ts">
  import { CircleAlert, ClipboardList, Plus, RefreshCw, Users } from '@lucide/svelte';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { m } from '#lib/paraglide/messages.js';
  import { translateStatus } from '#lib/localization.js';
  import { fetchResource, type DashboardRecord, type DashboardResource } from '#lib/dashboard-api.js';
  import { DASHBOARD_CONTEXT, type DashboardContext, type CreateKind } from '#lib/dashboard-context.js';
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
    createKind?: CreateKind;
  };

  let {
    title,
    description,
    resource,
    columns,
    applicationId = '',
    createKind,
  }: Props = $props();
  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  let rows = $state<DashboardRecord[]>([]);
  let loading = $state(true);
  let error = $state('');
  let requestId = 0;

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
      scope: applicationId ? m.dashboard_application() : m.dashboard_workspace(),
      columns: columns.map((column) => ({ ...column, label: translateColumn(column.label) })),
      noMatches: m.dashboard_no_matching_records(),
      noData: m.dashboard_no_title_yet({ title: pageTitle.toLowerCase() }),
      noMatchesDescription: m.dashboard_try_changing_search(),
      noDataDescription: m.dashboard_records_will_appear(),
      recordCount: visibleRows.length === 1 ? m.dashboard_record() : m.dashboard_records(),
      totalCount: rows.length === 1 ? m.dashboard_record() : m.dashboard_records(),
      resultCount: visibleRows.length === 1 ? m.dashboard_result() : m.dashboard_results(),
      addCustomer: m.dashboard_add_customer(),
      createApplication: m.dashboard_create_application(),
      refresh: m.dashboard_refresh(),
      refreshing: m.dashboard_refreshing(),
      statusUnknown: m.dashboard_status_unknown(),
      retry: m.dashboard_retry(),
    };
  });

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

  function statusVariant(status: unknown): 'default' | 'secondary' | 'outline' | 'destructive' {
    const value = textValue(status).toLowerCase();
    if (value === 'active' || value === 'published') return 'default';
    if (value === 'revoked' || value === 'expired' || value === 'suspended' || value === 'withdrawn') return 'destructive';
    return 'secondary';
  }

  async function refresh(): Promise<void> {
    const currentRequest = ++requestId;
    loading = true;
    error = '';
    try {
      rows = await fetchResource(resource, applicationId);
    } catch (reason) {
      if (currentRequest === requestId) error = reason instanceof Error ? reason.message : `Could not load ${title.toLowerCase()}.`;
    } finally {
      if (currentRequest === requestId) loading = false;
    }
  }

  $effect(() => {
    resource;
    applicationId;
    dashboard.state.dataVersion;
    void refresh();
  });
</script>

<section class="mb-[26px] flex items-end justify-between gap-5 max-[760px]:mb-5 max-[760px]:items-start">
  <div>
    <div class="mb-[7px] text-[9px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{pageCopy.scope}</div>
    <h1 class="m-0 text-[23px] font-semibold leading-[1.25] tracking-[-0.035em] max-[760px]:text-[21px] rtl:tracking-normal">{pageCopy.title}</h1>
    <p class="mt-1.5 mb-0 text-xs text-muted-foreground">{pageCopy.description}</p>
  </div>
  {#if createKind}<Button class="shrink-0 max-[760px]:px-2" onclick={() => dashboard.openCreate(createKind)}><Plus size={15} />{createKind === 'applications' ? pageCopy.createApplication : pageCopy.addCustomer}</Button>{/if}
</section>

<div class="flex min-h-[49px] items-center gap-3 rounded-t-lg border border-b-0 border-border bg-card p-2 max-[760px]:flex-wrap">
  <div class="flex-1 text-[11px] text-muted-foreground max-[760px]:min-w-[calc(50%_-_10px)]">
    {#if visibleRows.length !== rows.length}
      {m.dashboard_filtered_record_count({ visible: visibleRows.length, total: rows.length, label: pageCopy.totalCount })}
    {:else}
      {m.dashboard_record_count({ count: visibleRows.length, label: pageCopy.recordCount })}
    {/if}
  </div>
  <Button variant="outline" size="sm" loading={loading} loadingLabel={pageCopy.refreshing} onclick={refresh}><RefreshCw size={14} />{pageCopy.refresh}</Button>
</div>

{#if loading}
  <div class="grid gap-[9px] py-2" aria-label={pageCopy.refreshing}><span class="h-[50px] animate-pulse rounded-md border border-border bg-gradient-to-r from-card via-background to-card"></span><span class="h-[50px] animate-pulse rounded-md border border-border bg-gradient-to-r from-card via-background to-card"></span><span class="h-[50px] animate-pulse rounded-md border border-border bg-gradient-to-r from-card via-background to-card"></span></div>
{:else if error}
  <div class="flex items-center gap-2.5 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-[11px] text-[11px] text-destructive" role="alert"><CircleAlert size={16} class="shrink-0" />{error}<Button class="ms-auto" variant="outline" size="sm" onclick={refresh}>{pageCopy.retry}</Button></div>
{:else if visibleRows.length === 0}
  <div class="flex min-h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card p-[30px] text-center">
    <span class="grid size-[42px] place-items-center rounded-lg border border-border bg-background text-muted-foreground">{#if resource === 'users' || resource === 'employees' || resource === 'company'}<Users size={21} />{:else}<ClipboardList size={21} />{/if}</span>
    <h2 class="mt-3.5 mb-1 text-[13px] font-semibold">{rows.length ? pageCopy.noMatches : pageCopy.noData}</h2>
    <p class="mb-4 text-[11px] text-muted-foreground">{rows.length ? pageCopy.noMatchesDescription : pageCopy.noDataDescription}</p>
    {#if createKind && !rows.length}<Button onclick={() => dashboard.openCreate(createKind)}><Plus size={15} />{createKind === 'applications' ? pageCopy.createApplication : pageCopy.addCustomer}</Button>{/if}
  </div>
{:else}
  <div class="overflow-x-auto rounded-b-lg border border-border bg-card">
    <table class="w-full border-collapse text-start whitespace-nowrap">
      <thead><tr>{#each pageCopy.columns as column}<th class="h-[37px] border-b border-border bg-muted/50 px-3.5 text-[9px] font-semibold uppercase tracking-[0.045em] text-muted-foreground">{column.label}</th>{/each}</tr></thead>
      <tbody>
        {#each visibleRows as row}
          <tr class="hover:bg-muted/40">
            {#each pageCopy.columns as column}
              <td class="h-12 border-b border-border/70 px-3.5 text-[11px] last:border-b-0 max-[760px]:px-2.5">
                {#if column.status}<Badge variant={statusVariant(row[column.key])}>{textValue(row[column.key]) ? translateStatus(textValue(row[column.key]), dashboard.state.locale.current) : pageCopy.statusUnknown}</Badge>
                {:else if column.date}{formatDate(row[column.key])}
                {:else if column.person}<strong class="font-medium">{[textValue(row.first_name), textValue(row.last_name)].filter(Boolean).join(' ') || textValue(row[column.key]) || '—'}</strong>
                {:else if column.id}<code class="truncate font-mono text-[10px] text-muted-foreground">{textValue(row[column.key]) || '—'}</code>
                {:else}<span class={!row[column.key] ? 'text-muted-foreground' : ''}>{textValue(row[column.key]) || '—'}</span>{/if}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
    <div class="border-t border-border px-3.5 py-2.5 text-[10px] text-muted-foreground">{m.dashboard_showing_results({ count: visibleRows.length, label: pageCopy.resultCount })}</div>
  </div>
{/if}
