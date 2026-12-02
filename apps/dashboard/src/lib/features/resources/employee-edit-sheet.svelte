<script lang="ts">
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
  } from '@mulverse/ui/components/ui/select';
  import {
    Sheet,
    SheetContent,
    SheetFooter,
    SheetHeader,
    SheetTitle,
  } from '@mulverse/ui/components/ui/sheet';
  import type { EmploymentStatus, EmploymentType, UpdateEmployeeRequest } from '@mulverse/sdk';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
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

  let firstName = $state('');
  let lastName = $state('');
  let jobTitle = $state('');
  let workEmail = $state('');
  let workPhone = $state('');
  let employmentType = $state<EmploymentType>('full_time');
  let employmentStatus = $state<EmploymentStatus>('active');
  let pending = $state(false);
  let formError = $state('');

  $effect(() => {
    if (open) {
      firstName = initialValues.first_name;
      lastName = initialValues.last_name;
      jobTitle = initialValues.job_title;
      workEmail = initialValues.work_email;
      workPhone = initialValues.work_phone;
      employmentType = initialValues.employment_type;
      employmentStatus = initialValues.employment_status;
      formError = '';
    }
  });

  const typeItems = [
    { value: 'full_time', label: 'Full time' },
    { value: 'part_time', label: 'Part time' },
    { value: 'contractor', label: 'Contractor' },
    { value: 'intern', label: 'Intern' },
  ];
  const statusItems = [
    { value: 'active', label: 'Active' },
    { value: 'on_leave', label: 'On leave' },
    { value: 'probation', label: 'Probation' },
    { value: 'terminated', label: 'Terminated' },
  ];

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    formError = '';
    pending = true;
    try {
      await onSubmit({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        job_title: jobTitle.trim(),
        work_email: workEmail.trim(),
        work_phone: workPhone.trim() || null,
        employment_type: employmentType,
        employment_status: employmentStatus,
      });
      onClose();
    } catch (reason) {
      formError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
    } finally {
      pending = false;
    }
  }
</script>

<Sheet bind:open onOpenChange={(next) => !next && onClose()}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.dashboard_edit_employee()}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_cancel()} onclick={onClose}>
        <X size={15} />
      </Button>
    </SheetHeader>

    <form class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
      <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
        <div class="grid grid-cols-2 gap-3">
          <div class="flex flex-col gap-1.5">
            <Label for="emp-first">{m.dashboard_first_name()}</Label>
            <Input id="emp-first" bind:value={firstName} required />
          </div>
          <div class="flex flex-col gap-1.5">
            <Label for="emp-last">{m.dashboard_last_name()}</Label>
            <Input id="emp-last" bind:value={lastName} required />
          </div>
        </div>
        <div class="flex flex-col gap-1.5">
          <Label for="emp-title">{m.dashboard_job_title()}</Label>
          <Input id="emp-title" bind:value={jobTitle} required />
        </div>
        <div class="flex flex-col gap-1.5">
          <Label for="emp-email">Email</Label>
          <Input id="emp-email" type="email" bind:value={workEmail} required />
        </div>
        <div class="flex flex-col gap-1.5">
          <Label for="emp-phone">{m.dashboard_work_phone()}</Label>
          <Input id="emp-phone" bind:value={workPhone} />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="flex flex-col gap-1.5">
            <Label>{m.dashboard_employment_type()}</Label>
            <Select type="single" bind:value={employmentType} items={typeItems}>
              <SelectTrigger class="w-full">
                {typeItems.find((item) => item.value === employmentType)?.label ?? employmentType}
              </SelectTrigger>
              <SelectContent>
                {#each typeItems as item (item.value)}
                  <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
                {/each}
              </SelectContent>
            </Select>
          </div>
          <div class="flex flex-col gap-1.5">
            <Label>{m.dashboard_employment_status()}</Label>
            <Select type="single" bind:value={employmentStatus} items={statusItems}>
              <SelectTrigger class="w-full">
                {statusItems.find((item) => item.value === employmentStatus)?.label ?? employmentStatus}
              </SelectTrigger>
              <SelectContent>
                {#each statusItems as item (item.value)}
                  <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
                {/each}
              </SelectContent>
            </Select>
          </div>
        </div>
        {#if formError}
          <p class="m-0 text-xs text-destructive" role="alert">{formError}</p>
        {/if}
      </div>
      <SheetFooter class="shrink-0 flex-row justify-end gap-2 border-t border-border px-4 py-3">
        <Button type="button" variant="outline" size="sm" onclick={onClose}>
          {m.dashboard_cancel()}
        </Button>
        <Button type="submit" size="sm" loading={pending}>
          {m.dashboard_save_changes()}
        </Button>
      </SheetFooter>
    </form>
  </SheetContent>
</Sheet>
