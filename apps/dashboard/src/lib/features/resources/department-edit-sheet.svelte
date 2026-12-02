<script lang="ts">
  import { X } from '@lucide/svelte';
  import type { DepartmentStatus, UpdateDepartmentRequest } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
  } from '@mulverse/ui/components/ui/sheet';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import DepartmentForm from '#lib/features/resources/department-form.svelte';
  import { m } from '#lib/paraglide/messages.js';

  type Props = {
    open: boolean;
    locale: DashboardLocale;
    initialValues: {
      name: string;
      description: string;
      status: DepartmentStatus;
    };
    onSubmit: (values: UpdateDepartmentRequest) => Promise<void>;
    onClose: () => void;
  };

  let { open = $bindable(false), locale: _locale, initialValues, onSubmit, onClose }: Props = $props();
</script>

<Sheet bind:open onOpenChange={(next) => !next && onClose()}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.dashboard_edit_department()}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_cancel()} onclick={onClose}>
        <X size={15} />
      </Button>
    </SheetHeader>
    {#if open}
      <DepartmentForm mode="edit" {initialValues} onUpdate={onSubmit} onCancel={onClose} />
    {/if}
  </SheetContent>
</Sheet>
