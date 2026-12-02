<script lang="ts">
  import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
  import { Check, Copy, KeyRound, Link2, Plus, RefreshCw, Trash2, X } from '@lucide/svelte';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardTitle } from '@mulverse/ui/components/ui/card';
  import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
  } from '@mulverse/ui/components/ui/dialog';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
  } from '@mulverse/ui/components/ui/select';
  import { getContext } from 'svelte';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import { m } from '#lib/paraglide/messages.js';
  import {
    applicationsQueryOptions,
    attachApplicationMutationOptions,
    issueServiceApiKeyMutationOptions,
    orgApplicationsQueryOptions,
    resourceQueryOptions,
    revokeServiceApiKeyMutationOptions,
    serviceApiKeysQueryOptions,
  } from '#lib/queries.js';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const queryClient = useQueryClient();

  const customersQuery = createQuery(() => resourceQueryOptions('customers', ''));
  const applicationsQuery = createQuery(() => applicationsQueryOptions());

  const customers = $derived(customersQuery.data ?? []);
  const applications = $derived(applicationsQuery.data ?? []);
  const appsById = $derived(new Map(applications.map((a) => [String(a.id), String(a.name)])));

  let selectedCustomerId = $state('');
  let selectedAppCustomerId = $state('');
  let issuedRawKey = $state('');
  let copiedKey = $state(false);

  let attachOpen = $state(false);
  let attachAppId = $state('');
  let attachEnv = $state('production');
  let attachError = $state('');

  $effect(() => {
    if (!selectedCustomerId && customers.length > 0) {
      selectedCustomerId = String(customers[0]!.id);
    }
  });

  const orgAppsQuery = createQuery(() => orgApplicationsQueryOptions(selectedCustomerId));
  const orgApps = $derived(orgAppsQuery.data ?? []);

  $effect(() => {
    if (orgApps.length > 0 && !orgApps.some((a) => a.id === selectedAppCustomerId)) {
      selectedAppCustomerId = orgApps[0]!.id;
    } else if (orgApps.length === 0) {
      selectedAppCustomerId = '';
    }
  });

  const keysQuery = createQuery(() =>
    serviceApiKeysQueryOptions(selectedCustomerId, selectedAppCustomerId),
  );
  const keys = $derived(keysQuery.data ?? []);

  const attachMutation = createMutation(() => attachApplicationMutationOptions(queryClient));
  const issueKeyMutation = createMutation(() => issueServiceApiKeyMutationOptions(queryClient));
  const revokeKeyMutation = createMutation(() => revokeServiceApiKeyMutationOptions(queryClient));

  const customerItems = $derived(
    customers.map((c) => ({ value: String(c.id), label: String(c.name) })),
  );
  const orgAppItems = $derived(
    orgApps.map((link) => ({
      value: link.id,
      label: `${appsById.get(link.application_id) ?? link.application_id}${link.environment ? ` · ${link.environment}` : ''}`,
    })),
  );
  const appItems = $derived(
    applications.map((a) => ({ value: String(a.id), label: String(a.name) })),
  );

  async function issueKey(): Promise<void> {
    if (!selectedCustomerId || !selectedAppCustomerId) return;
    try {
      const res = await issueKeyMutation.mutateAsync({
        customerId: selectedCustomerId,
        applicationCustomerId: selectedAppCustomerId,
      });
      issuedRawKey = res.raw_key;
      copiedKey = false;
      dashboard.notify(m.dashboard_service_key_created(), 'success');
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : m.dashboard_action_failed(),
        'error',
      );
    }
  }

  async function revokeKey(id: string): Promise<void> {
    try {
      await revokeKeyMutation.mutateAsync(id);
      dashboard.notify(m.dashboard_service_key_revoked(), 'success');
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : m.dashboard_action_failed(),
        'error',
      );
    }
  }

  async function attachApp(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!selectedCustomerId || !attachAppId) return;
    attachError = '';
    try {
      const created = await attachMutation.mutateAsync({
        customerId: selectedCustomerId,
        applicationId: attachAppId,
        environment: attachEnv.trim() || undefined,
      });
      selectedAppCustomerId = created.id;
      attachOpen = false;
      dashboard.notify(m.dashboard_resource_created({ resource: m.dashboard_application() }), 'success');
    } catch (err) {
      attachError = err instanceof Error ? err.message : m.dashboard_action_failed();
    }
  }

  async function copyRawKey(): Promise<void> {
    if (!issuedRawKey) return;
    await navigator.clipboard.writeText(issuedRawKey);
    copiedKey = true;
    setTimeout(() => (copiedKey = false), 2000);
  }

  function formatDate(value: string): string {
    try {
      return new Intl.DateTimeFormat(dashboard.state.locale.current === 'ar' ? 'ar' : 'en', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(value));
    } catch {
      return value;
    }
  }
</script>

<svelte:head>
  <title>{m.dashboard_service_keys()} · Mulverse</title>
</svelte:head>

<section class="mb-6 flex flex-wrap items-center justify-between gap-4">
  <h1 class="m-0 text-xl font-semibold tracking-tight">{m.dashboard_service_keys()}</h1>
  <div class="flex flex-wrap items-center gap-2">
    <Button
      variant="outline"
      size="sm"
      disabled={!selectedCustomerId || applications.length === 0}
      onclick={() => {
        attachAppId = applications[0] ? String(applications[0].id) : '';
        attachError = '';
        attachOpen = true;
      }}
    >
      <Link2 size={14} />
      {m.dashboard_attach_application()}
    </Button>
    <Button
      size="sm"
      disabled={!selectedCustomerId || !selectedAppCustomerId}
      loading={issueKeyMutation.isPending}
      onclick={issueKey}
    >
      <Plus size={14} />
      {m.dashboard_issue_service_key()}
    </Button>
  </div>
</section>

<div class="mb-5 flex flex-wrap items-center gap-3">
  <div class="min-w-[220px]">
    <Select type="single" bind:value={selectedCustomerId} items={customerItems}>
      <SelectTrigger class="h-9 w-full bg-card text-xs">
        {customerItems.find((c) => c.value === selectedCustomerId)?.label ?? m.dashboard_customers()}
      </SelectTrigger>
      <SelectContent>
        {#each customerItems as item (item.value)}
          <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
        {/each}
      </SelectContent>
    </Select>
  </div>
  <div class="min-w-[240px]">
    <Select type="single" bind:value={selectedAppCustomerId} items={orgAppItems} disabled={orgApps.length === 0}>
      <SelectTrigger class="h-9 w-full bg-card text-xs">
        {orgAppItems.find((a) => a.value === selectedAppCustomerId)?.label ?? m.dashboard_select_application()}
      </SelectTrigger>
      <SelectContent>
        {#each orgAppItems as item (item.value)}
          <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
        {/each}
      </SelectContent>
    </Select>
  </div>
  <Button variant="ghost" size="icon-sm" onclick={() => keysQuery.refetch()} loading={keysQuery.isFetching}>
    <RefreshCw size={14} />
  </Button>
</div>

{#if issuedRawKey}
  <Card class="mb-5 border-primary/40 bg-card p-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="min-w-0 flex-1">
        <div class="text-xs font-semibold text-foreground">{m.dashboard_service_key_created()}</div>
        <code class="mt-2 block truncate rounded-md border border-border bg-muted/50 px-3 py-2 font-mono text-xs select-all">
          {issuedRawKey}
        </code>
      </div>
      <div class="flex items-center gap-1.5">
        <Button variant="outline" size="sm" onclick={copyRawKey}>
          {#if copiedKey}<Check size={14} />{:else}<Copy size={14} />{/if}
          <span>{copiedKey ? 'Copied' : 'Copy'}</span>
        </Button>
        <Button variant="ghost" size="icon-xs" onclick={() => (issuedRawKey = '')}>
          <X size={14} />
        </Button>
      </div>
    </div>
  </Card>
{/if}

{#if keysQuery.isPending}
  <div class="h-40 animate-pulse rounded-lg border border-border bg-card"></div>
{:else if !selectedAppCustomerId}
  <Card class="flex min-h-[220px] flex-col items-center justify-center gap-2 border-dashed bg-card p-8 text-center">
    <KeyRound size={22} class="text-muted-foreground" />
    <CardTitle class="text-sm font-semibold">{m.dashboard_attach_application()}</CardTitle>
    <Button
      size="sm"
      class="mt-2"
      disabled={!selectedCustomerId || applications.length === 0}
      onclick={() => {
        attachAppId = applications[0] ? String(applications[0].id) : '';
        attachOpen = true;
      }}
    >
      <Link2 size={14} />
      {m.dashboard_attach_application()}
    </Button>
  </Card>
{:else if keys.length === 0}
  <Card class="flex min-h-[220px] flex-col items-center justify-center gap-2 border-dashed bg-card p-8 text-center">
    <KeyRound size={22} class="text-muted-foreground" />
    <CardTitle class="text-sm font-semibold">{m.dashboard_no_matching_records()}</CardTitle>
    <Button size="sm" class="mt-2" onclick={issueKey} loading={issueKeyMutation.isPending}>
      <Plus size={14} />
      {m.dashboard_issue_service_key()}
    </Button>
  </Card>
{:else}
  <Card class="overflow-hidden border-border bg-card">
    <CardContent class="divide-y divide-border p-0">
      {#each keys as key (key.id)}
        <div class="flex items-center justify-between gap-4 px-5 py-3.5">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <code class="font-mono text-xs text-foreground">{key.id}</code>
              <Badge variant={key.revoked_at ? 'destructive' : 'lime'}>
                {key.revoked_at ? 'Revoked' : 'Active'}
              </Badge>
            </div>
            <p class="mt-1 mb-0 text-[11px] text-muted-foreground">
              {formatDate(key.created_at)}
            </p>
          </div>
          {#if !key.revoked_at}
            <Button
              variant="ghost"
              size="sm"
              class="text-destructive hover:text-destructive"
              onclick={() => revokeKey(key.id)}
              loading={revokeKeyMutation.isPending}
            >
              <Trash2 size={14} />
              {m.dashboard_revoke_service_key()}
            </Button>
          {/if}
        </div>
      {/each}
    </CardContent>
  </Card>
{/if}

<Dialog bind:open={attachOpen}>
  <DialogContent class="max-w-[400px]">
    <DialogHeader>
      <DialogTitle>{m.dashboard_attach_application()}</DialogTitle>
    </DialogHeader>
    <form class="space-y-4" onsubmit={attachApp}>
      <div class="space-y-1.5">
        <Label>{m.dashboard_application()}</Label>
        <Select type="single" bind:value={attachAppId} items={appItems}>
          <SelectTrigger class="w-full">
            {appItems.find((a) => a.value === attachAppId)?.label ?? m.dashboard_select_application()}
          </SelectTrigger>
          <SelectContent>
            {#each appItems as item (item.value)}
              <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
            {/each}
          </SelectContent>
        </Select>
      </div>
      <div class="space-y-1.5">
        <Label for="attach-env">{m.dashboard_environment()}</Label>
        <Input id="attach-env" bind:value={attachEnv} placeholder="production" />
      </div>
      {#if attachError}
        <p class="m-0 text-xs text-destructive" role="alert">{attachError}</p>
      {/if}
      <DialogFooter>
        <Button type="button" variant="outline" size="sm" onclick={() => (attachOpen = false)}>
          {m.dashboard_cancel()}
        </Button>
        <Button type="submit" size="sm" loading={attachMutation.isPending}>
          {m.dashboard_attach_application()}
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
