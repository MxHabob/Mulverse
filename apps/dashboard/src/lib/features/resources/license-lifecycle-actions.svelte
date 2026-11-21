<script lang="ts">
  import { Ban, Pause, RefreshCw } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
  } from '@mulverse/ui/components/ui/dialog';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { m } from '#lib/paraglide/messages.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import {
    renewLicenseActionSchema,
    revokeLicenseActionSchema,
  } from '#lib/schemas.js';

  type Action = 'suspend' | 'revoke' | 'renew';
  type Props = {
    status: string;
    validUntil?: string | null;
    onSuspend: () => Promise<void>;
    onRevoke: (reason: string) => Promise<void>;
    onRenew: (validUntil: string) => Promise<void>;
  };

  let { status, validUntil, onSuspend, onRevoke, onRenew }: Props = $props();
  let dialogOpen = $state(false);
  let action = $state<Action | null>(null);
  let reason = $state('');
  let renewedUntil = $state('');
  let error = $state('');
  let pending = $state(false);

  const actionTitle = $derived(
    action === 'suspend'
      ? m.dashboard_license_suspend()
      : action === 'revoke'
        ? m.dashboard_license_revoke()
        : m.dashboard_license_renew(),
  );

  function openAction(nextAction: Action): void {
    action = nextAction;
    reason = '';
    renewedUntil = '';
    error = '';
    dialogOpen = true;
  }

  async function submitAction(): Promise<void> {
    if (!action || pending) return;
    error = '';
    pending = true;
    try {
      if (action === 'suspend') {
        await onSuspend();
      } else if (action === 'revoke') {
        const parsed = revokeLicenseActionSchema.safeParse({ reason });
        if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Enter a revocation reason.');
        await onRevoke(parsed.data.reason);
      } else {
        const parsed = renewLicenseActionSchema.safeParse({ new_valid_until: renewedUntil });
        if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Enter a valid renewal date.');
        const nextValidUntil = new Date(parsed.data.new_valid_until);
        if (validUntil && nextValidUntil <= new Date(validUntil)) {
          throw new Error('Renewal expiration must extend the current license term.');
        }
        await onRenew(nextValidUntil.toISOString());
      }
      dialogOpen = false;
      action = null;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Could not complete the license action.';
    } finally {
      pending = false;
    }
  }
</script>

<div class="flex flex-wrap gap-2 border-t border-border pt-4">
  {#if status === 'active'}
    <Button type="button" variant="outline" onclick={() => openAction('suspend')}>
      <Pause size={14} />{m.dashboard_license_suspend()}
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

<Dialog bind:open={dialogOpen}>
  <DialogContent class="max-w-[420px] gap-0 p-5">
    <DialogHeader class="mb-4">
      <DialogTitle class="text-base">{actionTitle}</DialogTitle>
      <DialogDescription class="text-sm">
        {action === 'suspend'
          ? m.dashboard_license_suspend_help()
          : action === 'revoke'
            ? m.dashboard_license_revoke_help()
            : m.dashboard_license_renew_help()}
      </DialogDescription>
    </DialogHeader>
    {#if action === 'revoke'}
      <FormField label={m.dashboard_license_revoke_reason()} id="license-revoke-reason">
        <Input id="license-revoke-reason" required minlength={3} bind:value={reason} />
      </FormField>
    {:else if action === 'renew'}
      <FormField label={m.dashboard_column_valid_until()} id="license-renew-until">
        <Input id="license-renew-until" type="datetime-local" required bind:value={renewedUntil} />
      </FormField>
    {/if}
    {#if error}
      <p class="mt-3 mb-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{error}</p>
    {/if}
    <DialogFooter class="mt-5 flex-row justify-end gap-2">
      <Button type="button" variant="outline" disabled={pending} onclick={() => dialogOpen = false}>{m.dashboard_cancel()}</Button>
      <Button type="button" variant={action === 'revoke' ? 'destructive' : 'default'} loading={pending} loadingLabel={m.dashboard_license_saving()} onclick={() => void submitAction()}>
        {actionTitle}
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
