<script lang="ts">
  import { X } from '@lucide/svelte';
  import type { CatalogItemStatus, CreateEditionRequest, UpdateEditionRequest } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
  } from '@mulverse/ui/components/ui/sheet';
  import EditionForm from '#lib/features/resources/edition-form.svelte';
  import { m } from '#lib/paraglide/messages.js';

  type Props = {
    open: boolean;
    mode: 'create' | 'edit';
    initialValues?: {
      name: string;
      stable_key: string;
      description: string;
      status: CatalogItemStatus;
    };
    onCreate: (values: CreateEditionRequest) => Promise<void>;
    onUpdate: (values: UpdateEditionRequest) => Promise<void>;
    onClose: () => void;
  };

  let {
    open = $bindable(false),
    mode,
    initialValues,
    onCreate,
    onUpdate,
    onClose,
  }: Props = $props();
</script>

<Sheet bind:open onOpenChange={(next) => !next && onClose()}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.dashboard_editions()}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_cancel()} onclick={onClose}>
        <X size={15} />
      </Button>
    </SheetHeader>
    {#if open}
      <EditionForm {mode} {initialValues} {onCreate} {onUpdate} onCancel={onClose} />
    {/if}
  </SheetContent>
</Sheet>
