<script lang="ts">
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
  import { renewLicenseActionSchema, revokeLicenseActionSchema } from '#lib/schemas.js';
  import FormField from '#lib/shared/components/form-field.svelte';

  export type LicenseLifecycleAction = 'suspend' | 'reactivate' | 'revoke' | 'renew';

  type Props = {
    open?: boolean;
    action: LicenseLifecycleAction | null;
    validUntil?: string | null;
    onSuspend: () => Promise<void>;
    onReactivate?: () => Promise<void>;
    onRevoke: (reason: string) => Promise<void>;
    onRenew: (validUntil: string) => Promise<void>;
    onClose?: () => void;
  };

  let {
    open = $bindable(false),
    action,
    validUntil,
    onSuspend,
    onReactivate,
    onRevoke,
    onRenew,
    onClose,
  }: Props = $props();

  let reason = $state('');
  let renewedUntil = $state('');
  let error = $state('');
  let pending = $state(false);

  const actionTitle = $derived(
    action === 'suspend'
      ? m.dashboard_license_suspend()
      : action === 'reactivate'
        ? m.dashboard_license_reactivate()
        : action === 'revoke'
          ? m.dashboard_license_revoke()
          : m.dashboard_license_renew(),
  );

  const actionDescription = $derived(
    action === 'suspend'
      ? m.dashboard_license_suspend_help()
      : action === 'reactivate'
        ? m.dashboard_license_reactivate_help()
        : action === 'revoke'
          ? m.dashboard_license_revoke_help()
          : m.dashboard_license_renew_help(),
  );

  $effect(() => {
    if (open) {
      reason = '';
      renewedUntil = '';
      error = '';
    }
  });

  function close(): void {
    if (pending) return;
    open = false;
    onClose?.();
  }

  async function submitAction(): Promise<void> {
    if (!action || pending) return;
    error = '';
    pending = true;
    try {
      if (action === 'suspend') {
        await onSuspend();
      } else if (action === 'reactivate') {
        await onReactivate?.();
      } else if (action === 'revoke') {
        const parsed = revokeLicenseActionSchema.safeParse({ reason });
        if (!parsed.success) {
          throw new Error(parsed.error.issues[0]?.message ?? m.dashboard_revocation_reason_required());
        }
        await onRevoke(parsed.data.reason);
      } else {
        const parsed = renewLicenseActionSchema.safeParse({ new_valid_until: renewedUntil });
        if (!parsed.success) {
          throw new Error(parsed.error.issues[0]?.message ?? m.dashboard_renewal_date_invalid());
        }
        const nextValidUntil = new Date(parsed.data.new_valid_until);
        if (validUntil && nextValidUntil <= new Date(validUntil)) {
          throw new Error(m.dashboard_renewal_must_extend());
        }
        await onRenew(nextValidUntil.toISOString());
      }
      open = false;
      onClose?.();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : m.dashboard_action_failed();
    } finally {
      pending = false;
    }
  }
</script>

<Dialog
  bind:open
  onOpenChange={(isOpen) => {
    if (!isOpen) onClose?.();
  }}
>
  <DialogContent class="max-w-[420px] gap-0 p-5">
    <DialogHeader class="mb-4">
      <DialogTitle class="text-base">{actionTitle}</DialogTitle>
      <DialogDescription class="text-sm">{actionDescription}</DialogDescription>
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
      <Button type="button" variant="outline" disabled={pending} onclick={close}>{m.dashboard_cancel()}</Button>
      <Button
        type="button"
        variant={action === 'revoke' ? 'destructive' : 'default'}
        loading={pending}
        loadingLabel={m.dashboard_license_saving()}
        onclick={() => void submitAction()}
      >
        {actionTitle}
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
