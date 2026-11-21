<script lang="ts">
  import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
  } from '@mulverse/ui/components/ui/dialog';
  import { m } from '#lib/paraglide/messages.js';
  import RevokeApplicationKeyForm from '#lib/features/application-keys/revoke-application-key-form.svelte';

  type Props = {
    open?: boolean;
    pending: boolean;
    onSubmit: (reason: string) => Promise<void>;
    onClose: () => void;
  };

  let { open = $bindable(false), pending, onSubmit, onClose }: Props = $props();
</script>

<Dialog bind:open>
  <DialogContent class="max-w-[420px] gap-0 p-5">
    <DialogHeader class="mb-4">
      <DialogTitle class="text-base">{m.dashboard_revoke_key_title()}</DialogTitle>
      <DialogDescription class="text-sm">{m.dashboard_revoke_key_description()}</DialogDescription>
    </DialogHeader>
    <RevokeApplicationKeyForm {pending} {onSubmit} onCancel={onClose} />
  </DialogContent>
</Dialog>
