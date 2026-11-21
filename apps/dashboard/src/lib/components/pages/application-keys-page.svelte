<script lang="ts">
  import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
  import { CircleAlert, Copy, Download, KeyRound, Plus, RefreshCw, X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@mulverse/ui/components/ui/dialog';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { SvelteGrid, type GridActionEvent, type GridColumnDef } from '@mulverse/svelte-grid';
  import { getContext } from 'svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { translateStatus } from '#lib/localization.js';
  import {
    generateKeySchema,
    revokeApplicationKeySchema,
    updateApplicationKeySchema,
  } from '#lib/schemas.js';
  import {
    applicationKeyOptionsQueryOptions,
    generateApplicationKeyMutationOptions,
    resourceQueryOptions,
    revokeApplicationKeyMutationOptions,
    updateApplicationKeyMutationOptions,
    type DashboardRecord,
  } from '#lib/queries.js';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/dashboard-context.js';

  type Props = {
    applicationId: string;
  };
  type FormMode = 'create' | 'edit';

  let { applicationId }: Props = $props();
  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const queryClient = useQueryClient();
  let showForm = $state(false);
  let formMode = $state<FormMode>('create');
  let editingKeyId = $state('');
  const keyQuery = createQuery(() => resourceQueryOptions('keys', applicationId));
  const keyOptionsQuery = createQuery(() => ({
    ...applicationKeyOptionsQueryOptions(applicationId),
    enabled: showForm && formMode === 'create' && Boolean(applicationId),
  }));
  const customersQuery = createQuery(() => ({
    ...resourceQueryOptions('customers', ''),
    enabled: showForm,
  }));
  const generateMutation = createMutation(() =>
    generateApplicationKeyMutationOptions(queryClient, applicationId),
  );
  const updateMutation = createMutation(() =>
    updateApplicationKeyMutationOptions(queryClient, applicationId),
  );
  const revokeMutation = createMutation(() =>
    revokeApplicationKeyMutationOptions(queryClient, applicationId),
  );
  const rows = $derived(keyQuery.data ?? []);
  const customers = $derived(customersQuery.data ?? []);
  const options = $derived(keyOptionsQuery.data);
  const isFetching = $derived(keyQuery.isFetching);
  const filteredRows = $derived.by(() => {
    const search = dashboard.state.searchQuery.trim().toLowerCase();
    if (!search) return rows;
    return rows.filter((row) =>
      Object.values(row).some((value) => String(value ?? '').toLowerCase().includes(search)),
    );
  });
  const gridColumns = $derived.by(() => {
    dashboard.state.locale.current;
    return [
      { id: 'key_prefix', prop: 'key_prefix', header: m.dashboard_column_key(), width: 180, type: 'text', readonly: true },
      { id: 'key_type', prop: 'key_type', header: m.dashboard_column_type(), width: 150, type: 'text', readonly: true },
      { id: 'customer_name', prop: 'customer_name', header: m.dashboard_column_customer(), width: 190, type: 'text', readonly: true },
      {
        id: 'plan_name',
        prop: 'plan_name',
        header: m.dashboard_column_plan(),
        width: 170,
        type: 'text',
        readonly: true,
        accessor: (row) => row.plan_name ?? row.edition_name,
      },
      { id: 'created_at', prop: 'created_at', header: m.dashboard_column_created(), width: 160, type: 'date', readonly: true },
      { id: 'expires_at', prop: 'expires_at', header: m.dashboard_key_expires(), width: 160, type: 'date', readonly: true },
      { id: 'status', prop: 'status', header: m.dashboard_column_status(), width: 130, type: 'badge', readonly: true },
      {
        id: 'actions',
        type: 'action',
        header: '',
        width: 92,
        meta: {
          items: [
            {
              id: 'edit',
              icon: 'Pencil',
              label: m.dashboard_edit_key(),
              visible: (row: DashboardRecord) => ['generated', 'issued'].includes(text(row.status)),
            },
            {
              id: 'revoke',
              icon: 'Trash2',
              label: m.dashboard_revoke_key(),
              variant: 'destructive',
              visible: (row: DashboardRecord) => ['generated', 'issued'].includes(text(row.status)),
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
  const errorMessage = $derived(
    keyQuery.error instanceof Error
      ? keyQuery.error.message
      : keyQuery.isError ? m.dashboard_keys_load_error() : '',
  );
  const customerItems = $derived(customers.filter((customer) =>
    text(customer.status).toLowerCase() === 'active',
  ).map((customer) => ({
    value: text(customer.id),
    label: text(customer.name),
  })));
  const editionItems = $derived((options?.editions ?? []).map((edition) => ({
    value: edition.id,
    label: edition.name,
  })));
  const availablePlans = $derived((options?.plans ?? []).filter((plan) =>
    !editionId || plan.edition_id === editionId,
  ));
  const planItems = $derived(availablePlans.map((plan) => ({
    value: plan.id,
    label: plan.name,
  })));

  let keyType = $state<'redeemable' | 'customer_bound'>('redeemable');
  let customerId = $state('');
  let editionId = $state('');
  let planId = $state('');
  let validityDays = $state('');
  let licenseValidityDays = $state('');
  let expiresAt = $state('');
  let formError = $state('');
  let generatedKey = $state('');
  let revokeTarget = $state<DashboardRecord | null>(null);
  let revokeDialogOpen = $state(false);
  let revokeReason = $state('');
  let revokeError = $state('');

  function text(value: unknown): string {
    return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  }

  function formatDate(value: unknown): string {
    const timestamp = text(value);
    if (!timestamp) return m.dashboard_never();
    const date = new Date(timestamp);
    const locale = dashboard.state.locale.current === 'ar' ? 'ar' : 'en-US';
    return Number.isNaN(date.getTime())
      ? timestamp
      : date.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function formatCell(row: DashboardRecord, column: GridColumnDef): string {
    const value = column.accessor?.(row) ?? row[column.id ?? ''];
    if (column.id === 'key_type') {
      return value === 'customer_bound'
        ? m.dashboard_customer_bound_key()
        : m.dashboard_redeemable_key();
    }
    if (column.id === 'status') {
      return translateStatus(text(value), dashboard.state.locale.current);
    }
    if (column.type === 'date') return formatDate(value);
    return text(value) || '—';
  }

  function resetForm(): void {
    showForm = false;
    formMode = 'create';
    editingKeyId = '';
    keyType = 'redeemable';
    customerId = '';
    editionId = '';
    planId = '';
    validityDays = '';
    licenseValidityDays = '';
    expiresAt = '';
    formError = '';
  }

  function startCreate(): void {
    resetForm();
    showForm = true;
  }

  function startEdit(key: DashboardRecord): void {
    formMode = 'edit';
    editingKeyId = text(key.id);
    customerId = text(key.issued_to_customer_id);
    editionId = text(key.edition_id);
    planId = text(key.plan_id);
    expiresAt = toLocalDateTime(text(key.expires_at));
    formError = '';
    showForm = true;
  }

  function toLocalDateTime(value: string): string {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return localDate.toISOString().slice(0, 16);
  }

  async function submitForm(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    formError = '';

    if (formMode === 'create') {
      if (keyType === 'customer_bound' && !customerId) {
        formError = m.dashboard_select_customer();
        return;
      }
      const parsed = generateKeySchema.safeParse({
        application_id: applicationId,
        edition_id: editionId || undefined,
        plan_id: planId || undefined,
        issued_to_customer_id: keyType === 'customer_bound' ? customerId : undefined,
        validity_days: validityDays.trim() ? Number(validityDays) : undefined,
        license_validity_days: licenseValidityDays.trim() ? Number(licenseValidityDays) : undefined,
      });
      if (!parsed.success) {
        formError = parsed.error.issues[0]?.message ?? m.dashboard_key_options_error();
        return;
      }

      try {
        const result = await generateMutation.mutateAsync({
          edition_id: parsed.data.edition_id,
          plan_id: parsed.data.plan_id,
          issued_to_customer_id: parsed.data.issued_to_customer_id,
          validity_days: parsed.data.validity_days,
          license_validity_days: parsed.data.license_validity_days,
        });
        generatedKey = result.raw_key;
        resetForm();
      } catch (reason) {
        formError = reason instanceof Error ? reason.message : m.dashboard_key_options_error();
      }
      return;
    }

    const parsed = updateApplicationKeySchema.safeParse({
      issued_to_customer_id: customerId || undefined,
      expires_at: expiresAt ? new Date(expiresAt).toISOString() : undefined,
    });
    if (!parsed.success) {
      formError = parsed.error.issues[0]?.message ?? m.dashboard_key_options_error();
      return;
    }

    try {
      await updateMutation.mutateAsync({
        id: editingKeyId,
        input: parsed.data,
      });
      resetForm();
    } catch (reason) {
      formError = reason instanceof Error ? reason.message : m.dashboard_key_options_error();
    }
  }

  function handleGridAction(event: GridActionEvent): void {
    if (event.actionId === 'edit') startEdit(event.row);
    if (event.actionId === 'revoke') {
      revokeTarget = event.row;
      revokeReason = '';
      revokeError = '';
      revokeDialogOpen = true;
    }
  }

  async function confirmRevoke(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const id = text(revokeTarget?.id);
    const parsed = revokeApplicationKeySchema.safeParse({ reason: revokeReason });
    if (!id || !parsed.success) {
      revokeError = parsed.success
        ? m.dashboard_revoke_reason()
        : parsed.error.issues[0]?.message ?? m.dashboard_revoke_reason();
      return;
    }

    try {
      await revokeMutation.mutateAsync({ id, input: parsed.data });
      revokeDialogOpen = false;
      revokeTarget = null;
    } catch (reason) {
      revokeError = reason instanceof Error ? reason.message : m.dashboard_key_options_error();
    }
  }

  async function copyKey(): Promise<void> {
    try {
      await navigator.clipboard.writeText(generatedKey);
      dashboard.notify(m.dashboard_key_copied(), 'success');
    } catch (reason) {
      dashboard.notify(reason instanceof Error ? reason.message : m.dashboard_copy_key(), 'error');
    }
  }

  async function refresh(): Promise<void> {
    await keyQuery.refetch();
  }

  function exportCsv(): void {
    const columns = gridColumns.filter((column) => column.type !== 'action');
    const records = [
      columns.map((column) => text(column.header)),
      ...filteredRows.map((row) => columns.map((column) => formatCell(row, column))),
    ];
    const csv = `\uFEFF${records
      .map((record) => record.map(escapeCsvValue).join(','))
      .join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'application-keys.csv';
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

{#if generatedKey}
  <Card class="mb-4 gap-3 border-primary/30 bg-primary/5 p-4">
    <CardContent class="flex flex-wrap items-center gap-3 p-0">
      <KeyRound class="shrink-0 text-primary" size={18} />
      <div class="min-w-0 flex-1">
        <CardTitle class="text-sm">{m.dashboard_key_created()}</CardTitle>
        <p class="mt-1 mb-0 text-xs text-muted-foreground">{m.dashboard_key_created_once()}</p>
        <code class="mt-2 block break-all rounded border border-border bg-background px-3 py-2 font-mono text-sm">{generatedKey}</code>
      </div>
      <Button variant="outline" size="sm" onclick={copyKey}><Copy size={14} />{m.dashboard_copy_key()}</Button>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_close_dialog()} onclick={() => (generatedKey = '')}><X size={15} /></Button>
    </CardContent>
  </Card>
{/if}

{#if showForm}
  <Card class="mb-4 gap-4 border-border p-4">
    <div class="flex items-center justify-between gap-3">
      <CardTitle class="text-sm">{formMode === 'create' ? m.dashboard_create_key() : m.dashboard_edit_key()}</CardTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_close_dialog()} onclick={resetForm}><X size={15} /></Button>
    </div>
    {#if (formMode === 'create' && keyOptionsQuery.isError) || customersQuery.isError}
      <div class="flex items-center gap-2 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">
        <CircleAlert size={15} />{m.dashboard_key_options_error()}
      </div>
    {:else if (formMode === 'create' && keyOptionsQuery.isPending) || customersQuery.isPending}
      <div class="grid gap-3 sm:grid-cols-2" aria-label={m.dashboard_loading_applications()}>
        <div class="h-9 animate-pulse rounded-md bg-muted"></div>
        <div class="h-9 animate-pulse rounded-md bg-muted"></div>
      </div>
    {:else}
      <form class="grid gap-4" onsubmit={submitForm}>
        {#if formMode === 'create'}
          <div class="grid gap-1.5">
            <Label for="key-type">{m.dashboard_key_type()}</Label>
            <Select type="single" value={keyType} items={[
              { value: 'redeemable', label: m.dashboard_redeemable_key() },
              { value: 'customer_bound', label: m.dashboard_customer_bound_key() },
            ]} onValueChange={(value) => (keyType = value === 'customer_bound' ? 'customer_bound' : 'redeemable')}>
              <SelectTrigger id="key-type" class="w-full"><span>{keyType === 'redeemable' ? m.dashboard_redeemable_key() : m.dashboard_customer_bound_key()}</span></SelectTrigger>
              <SelectContent>
                <SelectItem value="redeemable" label={m.dashboard_redeemable_key()}>{m.dashboard_redeemable_key()}</SelectItem>
                <SelectItem value="customer_bound" label={m.dashboard_customer_bound_key()}>{m.dashboard_customer_bound_key()}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        {/if}

        {#if formMode === 'create' && keyType === 'customer_bound' || formMode === 'edit'}
          <div class="grid gap-1.5">
            <Label for="key-customer">{m.dashboard_column_customer()}</Label>
            <Select type="single" value={customerId} items={customerItems} onValueChange={(value) => (customerId = value ?? '')}>
              <SelectTrigger id="key-customer" class="w-full"><span>{customerItems.find((item) => item.value === customerId)?.label ?? m.dashboard_select_customer()}</span></SelectTrigger>
              <SelectContent>
                {#each customerItems as item (item.value)}
                  <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
                {/each}
              </SelectContent>
            </Select>
            {#if customerItems.length === 0}<p class="m-0 text-xs text-muted-foreground">{m.dashboard_no_customers()}</p>{/if}
          </div>
        {/if}

        {#if formMode === 'create'}
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="grid gap-1.5">
              <Label for="key-edition">{m.dashboard_column_edition()}</Label>
              <Select type="single" value={editionId} items={editionItems} onValueChange={(value) => { editionId = value ?? ''; if (planId && !availablePlans.some((plan) => plan.id === planId)) planId = ''; }}>
                <SelectTrigger id="key-edition" class="w-full"><span>{editionItems.find((item) => item.value === editionId)?.label ?? m.dashboard_select_edition()}</span></SelectTrigger>
                <SelectContent>
                  {#each editionItems as item (item.value)}
                    <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
                  {/each}
                </SelectContent>
              </Select>
              {#if editionItems.length === 0}<p class="m-0 text-xs text-muted-foreground">{m.dashboard_no_editions()}</p>{/if}
            </div>
            <div class="grid gap-1.5">
              <Label for="key-plan">{m.dashboard_column_plan()}</Label>
              <Select type="single" value={planId} items={planItems} onValueChange={(value) => { planId = value ?? ''; const plan = availablePlans.find((item) => item.id === value); if (plan) editionId = plan.edition_id; }}>
                <SelectTrigger id="key-plan" class="w-full"><span>{planItems.find((item) => item.value === planId)?.label ?? m.dashboard_select_plan()}</span></SelectTrigger>
                <SelectContent>
                  {#each planItems as item (item.value)}
                    <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
                  {/each}
                </SelectContent>
              </Select>
              {#if planItems.length === 0}<p class="m-0 text-xs text-muted-foreground">{m.dashboard_no_plans()}</p>{/if}
            </div>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="grid gap-1.5">
              <Label for="key-validity">{m.dashboard_key_validity_days()}</Label>
              <Input id="key-validity" type="number" min="1" step="1" bind:value={validityDays} />
            </div>
            <div class="grid gap-1.5">
              <Label for="license-validity">{m.dashboard_license_validity_days()}</Label>
              <Input id="license-validity" type="number" min="1" step="1" bind:value={licenseValidityDays} />
            </div>
          </div>
        {:else}
          <div class="grid gap-1.5">
            <Label for="key-expiration">{m.dashboard_key_expires()}</Label>
            <Input id="key-expiration" type="datetime-local" bind:value={expiresAt} />
          </div>
        {/if}

        {#if formError}<p class="m-0 text-xs text-destructive" role="alert">{formError}</p>{/if}
        <div class="flex justify-end gap-2 border-t border-border pt-3">
          <Button type="button" variant="outline" onclick={resetForm}>{m.dashboard_cancel()}</Button>
          {#if formMode === 'create'}
            <Button type="submit" loading={generateMutation.isPending} loadingLabel={m.dashboard_generating_key()}><KeyRound size={14} />{m.dashboard_generate_key()}</Button>
          {:else}
            <Button type="submit" loading={updateMutation.isPending} loadingLabel={m.dashboard_updating_key()}>{m.dashboard_update_key()}</Button>
          {/if}
        </div>
      </form>
    {/if}
  </Card>
{/if}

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
      height="min(64vh, calc(100dvh - 300px), 620px)"
      toolbar={false}
      rtl={dashboard.state.locale.current === 'ar'}
      readonly
      showSearch={false}
      showFilterButton={false}
      showExportButton={false}
      allowRowMutation={false}
      onaction={handleGridAction}
      formatCellValue={formatCell}
    />
  </Card>
{/if}

<Dialog bind:open={revokeDialogOpen}>
  <DialogContent class="max-w-[420px] gap-0 p-5">
    <DialogHeader class="mb-4">
      <DialogTitle class="text-base">{m.dashboard_revoke_key_title()}</DialogTitle>
      <DialogDescription class="text-sm">{m.dashboard_revoke_key_description()}</DialogDescription>
    </DialogHeader>
    <form class="grid gap-4" onsubmit={confirmRevoke}>
      <div class="grid gap-1.5">
        <Label for="revoke-reason">{m.dashboard_revoke_reason()}</Label>
        <Input id="revoke-reason" required minlength={2} bind:value={revokeReason} />
      </div>
      {#if revokeError}<p class="m-0 text-xs text-destructive" role="alert">{revokeError}</p>{/if}
      <DialogFooter class="gap-2">
        <Button type="button" variant="outline" onclick={() => (revokeDialogOpen = false)}>{m.dashboard_cancel()}</Button>
        <Button type="submit" variant="destructive" loading={revokeMutation.isPending} loadingLabel={m.dashboard_updating_key()}>{m.dashboard_confirm_revoke()}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
