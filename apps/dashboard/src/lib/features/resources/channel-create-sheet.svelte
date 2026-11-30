<script lang="ts">
  import { createMutation, useQueryClient } from '@tanstack/svelte-query';
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import { createChannelMutationOptions } from '#lib/queries.js';
  import { m } from '#lib/paraglide/messages.js';
  import type { CreateChannelFormValues } from '#lib/schemas.js';
  import ChannelForm from '#lib/features/resources/channel-form.svelte';

  type Props = {
    open?: boolean;
    applicationId: string;
    onClose: () => void;
  };

  let { open = $bindable(false), applicationId, onClose }: Props = $props();
  const queryClient = useQueryClient();
  const createMutationStore = createMutation(() => createChannelMutationOptions(queryClient, applicationId));

  async function createChannel(values: CreateChannelFormValues): Promise<void> {
    await createMutationStore.mutateAsync(values);
  }
</script>

<Sheet bind:open>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.dashboard_create_release_channel()}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_close_dialog()} onclick={onClose}><X size={15} /></Button>
    </SheetHeader>
    {#if open}<ChannelForm onSubmit={createChannel} onCancel={onClose} />{/if}
  </SheetContent>
</Sheet>
