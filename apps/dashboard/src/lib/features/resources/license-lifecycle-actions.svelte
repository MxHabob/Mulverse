<script lang="ts">
  import { Ban, Pause, Play, RefreshCw } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import LicenseLifecycleDialog, {
    type LicenseLifecycleAction,
  } from '#lib/features/resources/license-lifecycle-dialog.svelte';
  import { m } from '#lib/paraglide/messages.js';

  type Props = {
    status: string;
    validUntil?: string | null;
    onSuspend: () => Promise<void>;
    onReactivate?: () => Promise<void>;
    onRevoke: (reason: string) => Promise<void>;
    onRenew: (validUntil: string) => Promise<void>;
  };

  let { status, validUntil, onSuspend, onReactivate, onRevoke, onRenew }: Props = $props();
  let dialogOpen = $state(false);
  let action = $state<LicenseLifecycleAction | null>(null);

  function openAction(nextAction: LicenseLifecycleAction): void {
    action = nextAction;
    dialogOpen = true;
  }

  function clearAction(): void {
    action = null;
  }
</script>

<div class="flex flex-wrap gap-2 border-t border-border pt-4">
  {#if status === 'active'}
    <Button type="button" variant="outline" onclick={() => openAction('suspend')}>
      <Pause size={14} />{m.dashboard_license_suspend()}
    </Button>
  {:else if status === 'suspended' && onReactivate}
    <Button type="button" variant="outline" onclick={() => openAction('reactivate')}>
      <Play size={14} />{m.dashboard_license_reactivate()}
    </Button>
  {/if}
  {#if status !== 'revoked'}
    <Button type="button" variant="outline" onclick={() => openAction('renew')}>
      <RefreshCw size={14} />{m.dashboard_license_renew()}
    </Button>
    <Button type="button" variant="destructive" onclick={() => openAction('revoke')}>
      <Ban size={14} />{m.dashboard_license_revoke()}
    </Button>
  {/if}
</div>

<LicenseLifecycleDialog
  bind:open={dialogOpen}
  {action}
  {validUntil}
  {onSuspend}
  {onReactivate}
  {onRevoke}
  {onRenew}
  onClose={clearAction}
/>
