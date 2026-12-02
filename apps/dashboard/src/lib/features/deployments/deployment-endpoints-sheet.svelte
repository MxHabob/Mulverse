<script lang="ts">
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
  } from '@mulverse/ui/components/ui/sheet';
  import DeploymentEndpointsForm from '#lib/features/deployments/deployment-endpoints-form.svelte';
  import { m } from '#lib/paraglide/messages.js';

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
    {#if open}
      <DeploymentEndpointsForm {deploymentId} {onNotify} />
    {/if}
  </SheetContent>
</Sheet>
