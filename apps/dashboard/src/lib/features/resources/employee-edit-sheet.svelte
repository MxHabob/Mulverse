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
    SheetClose,
    SheetContent,
    SheetDescription,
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

  let { open = $bindable(false), locale, initialValues, onSubmit, onClose }: Props = $props();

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
  <SheetContent side={locale === 'ar' ? 'left' : 'right'} class="w-full max-w-[420px] p-0">
    <SheetHeader class="flex flex-row items-start justify-between border-b border-border px-5 py-4">
      <div>
        <SheetTitle class="text-sm font-semibold">{m.dashboard_edit_employee()}</SheetTitle>
        <SheetDescription class="mt-1 text-xs text-muted-foreground">
          {m.dashboard_employees_intro()}
        </SheetDescription>
      </div>
      <SheetClose class="rounded-md p-1 text-muted-foreground hover:bg-muted">
        <X size={16} />
      </SheetClose>
    </SheetHeader>

    <form class="flex flex-col gap-4 p-5" onsubmit={submit}>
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
      <div class="mt-2 flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onclick={onClose}>
          {m.dashboard_cancel()}
        </Button>
        <Button type="submit" size="sm" loading={pending}>
          {m.dashboard_save_changes()}
        </Button>
      </div>
    </form>
  </SheetContent>
</Sheet>
