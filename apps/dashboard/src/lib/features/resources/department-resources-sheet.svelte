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
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import DepartmentResourcesForm from '#lib/features/resources/department-resources-form.svelte';
  import { m } from '#lib/paraglide/messages.js';

  type Props = {
    open: boolean;
    departmentId: string;
    departmentName: string;
    locale: DashboardLocale;
    onClose: () => void;
    onSaved: () => void;
  };

  let {
    open = $bindable(false),
    departmentId,
    departmentName,
    locale: _locale,
    onClose,
    onSaved,
  }: Props = $props();
</script>

<Sheet bind:open onOpenChange={(next) => !next && onClose()}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <div>
        <SheetTitle class="text-base font-semibold">{m.dashboard_department_resources_title()}</SheetTitle>
        <SheetDescription class="mt-0.5 text-xs text-muted-foreground">{departmentName}</SheetDescription>
      </div>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_cancel()} onclick={onClose}>
        <X size={15} />
      </Button>
    </SheetHeader>
    {#if open}
      <DepartmentResourcesForm {departmentId} onCancel={onClose} {onSaved} />
    {/if}
  </SheetContent>
</Sheet>
