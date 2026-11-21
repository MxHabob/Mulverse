<script lang="ts">
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import { m } from '#lib/paraglide/messages.js';
  import type { InviteMemberFormValues } from '#lib/schemas.js';
  import CustomerInviteForm from '#lib/features/resources/customer-invite-form.svelte';

  type Option = { value: string; label: string };
  type Props = {
    open?: boolean;
    roles: Option[];
    invitedBy: string;
    onSubmit: (values: InviteMemberFormValues) => Promise<void>;
    onClose: () => void;
  };

  let { open = $bindable(false), roles, invitedBy, onSubmit, onClose }: Props = $props();
</script>

<Sheet bind:open>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.dashboard_invite_customer_member()}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_close_dialog()} onclick={onClose}><X size={15} /></Button>
    </SheetHeader>
    {#if open}<CustomerInviteForm {roles} {invitedBy} {onSubmit} onCancel={onClose} />{/if}
  </SheetContent>
</Sheet>
