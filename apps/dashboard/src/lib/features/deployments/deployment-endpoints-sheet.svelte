<script lang="ts">
  import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
  import { Plus, X } from '@lucide/svelte';
  import type { EndpointNetworkScope, EndpointStatus } from '@mulverse/sdk';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
  } from '@mulverse/ui/components/ui/select';
  import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
  } from '@mulverse/ui/components/ui/sheet';
  import { m } from '#lib/paraglide/messages.js';
  import {
    createDeploymentEndpointMutationOptions,
    deploymentEndpointsQueryOptions,
    updateDeploymentEndpointMutationOptions,
  } from '#lib/queries.js';

  type Props = {
    open: boolean;
    deploymentId: string;
    deploymentName: string;
    onClose: () => void;
    onNotify: (message: string, kind?: 'success' | 'error') => void;
  };

  let {
    open = $bindable(false),
    deploymentId,
    deploymentName,
    onClose,
    onNotify,
  }: Props = $props();

  const queryClient = useQueryClient();
  const endpointsQuery = createQuery(() => deploymentEndpointsQueryOptions(deploymentId));
  const createMutation = createMutation(() => createDeploymentEndpointMutationOptions(queryClient));
  const updateMutation = createMutation(() => updateDeploymentEndpointMutationOptions(queryClient));

  let url = $state('');
  let networkScope = $state<EndpointNetworkScope>('public');
  let formError = $state('');

  const endpoints = $derived(endpointsQuery.data ?? []);
  const scopeItems = [
    { value: 'public', label: 'Public' },
    { value: 'local_network', label: 'Local network' },
  ];

  async function addEndpoint(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    formError = '';
    try {
      await createMutation.mutateAsync({
        deploymentId,
        input: { url: url.trim(), network_scope: networkScope },
      });
      url = '';
      onNotify(m.dashboard_endpoint_created(), 'success');
    } catch (err) {
      formError = err instanceof Error ? err.message : m.dashboard_action_failed();
    }
  }

  async function toggleStatus(id: string, current: EndpointStatus): Promise<void> {
    const nextStatus: EndpointStatus = current === 'active' ? 'disabled' : 'active';
    try {
      await updateMutation.mutateAsync({ id, input: { status: nextStatus } });
      onNotify(m.dashboard_deployment_updated(), 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : m.dashboard_action_failed(), 'error');
    }
  }
</script>

<Sheet bind:open onOpenChange={(next) => !next && onClose()}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <div>
        <SheetTitle class="text-base font-semibold">{m.dashboard_endpoints()}</SheetTitle>
        <SheetDescription class="mt-0.5 text-xs text-muted-foreground">{deploymentName}</SheetDescription>
      </div>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_cancel()} onclick={onClose}>
        <X size={15} />
      </Button>
    </SheetHeader>

    <div class="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto p-4 scrollbar-none">
      <form class="space-y-3 rounded-lg border border-border bg-muted/20 p-3.5" onsubmit={addEndpoint}>
        <div class="space-y-1.5">
          <Label for="endpoint-url" class="text-xs">Endpoint URL</Label>
          <Input id="endpoint-url" type="url" placeholder="https://school.example.com" bind:value={url} required />
        </div>
        <div class="flex items-end gap-2">
          <div class="flex-1 space-y-1.5">
            <Label class="text-xs">Network scope</Label>
            <Select type="single" bind:value={networkScope} items={scopeItems}>
              <SelectTrigger class="h-9 w-full bg-card text-xs">
                {scopeItems.find((s) => s.value === networkScope)?.label ?? networkScope}
              </SelectTrigger>
              <SelectContent>
                {#each scopeItems as item (item.value)}
                  <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
                {/each}
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" size="sm" loading={createMutation.isPending}>
            <Plus size={14} />
            {m.dashboard_add_endpoint()}
          </Button>
        </div>
        {#if formError}
          <p class="m-0 text-xs text-destructive" role="alert">{formError}</p>
        {/if}
      </form>

      {#if endpointsQuery.isPending}
        <div class="h-24 animate-pulse rounded-md bg-muted"></div>
      {:else if endpoints.length === 0}
        <p class="m-0 py-4 text-center text-xs text-muted-foreground">{m.dashboard_no_matching_records()}</p>
      {:else}
        <div class="divide-y divide-border rounded-lg border border-border">
          {#each endpoints as ep (ep.id)}
            <div class="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div class="min-w-0">
                <div class="truncate font-mono text-xs text-foreground">{ep.url}</div>
                <div class="mt-1 flex items-center gap-2">
                  <Badge variant="outline">{ep.network_scope}</Badge>
                  <Badge variant={ep.status === 'active' ? 'lime' : 'secondary'}>{ep.status}</Badge>
                </div>
              </div>
              {#if ep.status !== 'revoked'}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onclick={() => toggleStatus(ep.id, ep.status)}
                  loading={updateMutation.isPending}
                >
                  {ep.status === 'active' ? m.dashboard_disabled() : m.dashboard_active()}
                </Button>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
    </div>
  </SheetContent>
</Sheet>
