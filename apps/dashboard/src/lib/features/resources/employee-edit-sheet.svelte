<script lang="ts">
  import { X } from '@lucide/svelte';
  import type { EmploymentStatus, EmploymentType, UpdateEmployeeRequest } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
  } from '@mulverse/ui/components/ui/sheet';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import EmployeeForm from '#lib/features/resources/employee-form.svelte';
  import { m } from '#lib/paraglide/messages.js';

  type Props = {
    open: boolean;
    locale: DashboardLocale;
    initialValues: {
      first_name: string;
      last_name: string;
      job_title: string;
      work_email: string;
      work_phone: string;
      employment_type: EmploymentType;
      employment_status: EmploymentStatus;
    };
    onSubmit: (values: UpdateEmployeeRequest) => Promise<void>;
    onClose: () => void;
  };

  let { open = $bindable(false), locale: _locale, initialValues, onSubmit, onClose }: Props = $props();
</script>

<Sheet bind:open onOpenChange={(next) => !next && onClose()}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.dashboard_edit_employee()}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_cancel()} onclick={onClose}>
        <X size={15} />
      </Button>
    </SheetHeader>
    {#if open}
      <EmployeeForm mode="edit" {initialValues} onUpdate={onSubmit} onCancel={onClose} />
    {/if}
  </SheetContent>
</Sheet>
