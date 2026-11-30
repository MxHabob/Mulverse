<script lang="ts">
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import type { UpdateApplicationFormValues } from '#lib/schemas.js';
  import { m } from '#lib/paraglide/messages.js';
  import ApplicationEditForm from '#lib/features/applications/application-edit-form.svelte';

  type Props = {
    open?: boolean;
    initialValues: UpdateApplicationFormValues;
    onSubmit: (values: UpdateApplicationFormValues) => Promise<void>;
    onClose: () => void;
  };

  let { open = $bindable(false), initialValues, onSubmit, onClose }: Props = $props();
</script>

<Sheet bind:open>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.dashboard_edit_application()}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_close_dialog()} onclick={onClose}><X size={15} /></Button>
    </SheetHeader>
    {#if open}<ApplicationEditForm {initialValues} {onSubmit} onCancel={onClose} />{/if}
  </SheetContent>
</Sheet>
