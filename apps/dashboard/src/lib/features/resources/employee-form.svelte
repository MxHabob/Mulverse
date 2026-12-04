<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import type { EmploymentStatus, EmploymentType, UpdateEmployeeRequest } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { untrack } from 'svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import {
    createEmployeeSchema,
    type CreateEmployeeFormInput,
    type CreateEmployeeFormValues,
  } from '#lib/schemas.js';

  type Option = { value: string; label: string };
  type UserOption = { value: string; label: string; email: string };
  type Props = {
    mode?: 'create' | 'edit';
    departments?: Option[];
    users?: UserOption[];
    initialValues?: {
      first_name: string;
      last_name: string;
      job_title: string;
      work_email: string;
      work_phone: string;
      employment_type: EmploymentType;
      employment_status: EmploymentStatus;
    };
    onSubmit?: (values: CreateEmployeeFormValues) => Promise<void>;
    onUpdate?: (values: UpdateEmployeeRequest) => Promise<void>;
    onCancel: () => void;
  };

  let {
    mode = 'create',
    departments = [],
    users = [],
    initialValues,
    onSubmit,
    onUpdate,
    onCancel,
  }: Props = $props();

  let submitError = $state('');
  let firstName = $state(untrack(() => initialValues?.first_name ?? ''));
  let lastName = $state(untrack(() => initialValues?.last_name ?? ''));
  let jobTitle = $state(untrack(() => initialValues?.job_title ?? ''));
  let workEmail = $state(untrack(() => initialValues?.work_email ?? ''));
  let workPhone = $state(untrack(() => initialValues?.work_phone ?? ''));
  let employmentType = $state<EmploymentType>(untrack(() => initialValues?.employment_type ?? 'full_time'));
  let employmentStatus = $state<EmploymentStatus>(untrack(() => initialValues?.employment_status ?? 'active'));
  let editPending = $state(false);

  $effect(() => {
    if (mode === 'edit' && initialValues) {
      firstName = initialValues.first_name;
      lastName = initialValues.last_name;
      jobTitle = initialValues.job_title;
      workEmail = initialValues.work_email;
      workPhone = initialValues.work_phone;
      employmentType = initialValues.employment_type;
      employmentStatus = initialValues.employment_status;
      submitError = '';
    }
  });

  const typeItems = $derived([
    { value: 'full_time', label: m.dashboard_full_time() },
    { value: 'part_time', label: m.dashboard_part_time() },
    { value: 'contractor', label: m.dashboard_contractor() },
    { value: 'intern', label: m.dashboard_intern() },
  ]);
  const statusItems = [
    { value: 'active', label: 'Active' },
    { value: 'on_leave', label: 'On leave' },
    { value: 'probation', label: 'Probation' },
    { value: 'terminated', label: 'Terminated' },
  ];

  const defaultValues: CreateEmployeeFormInput = {
    user_id: '',
    employee_number: '',
    work_email: '',
    job_title: '',
    hire_date: new Date().toISOString().slice(0, 10),
    employment_type: 'full_time',
    department_id: '',
  };
  let lastAutoEmail = '';
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: createEmployeeSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit?.(createEmployeeSchema.parse(value));
        onCancel();
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
      }
    },
  }));

  function handleUserChange(userId: string): void {
    const selectedUser = users.find((item) => item.value === userId);
    const currentEmail = form.getFieldValue('work_email').trim();
    if (selectedUser && (!currentEmail || currentEmail === lastAutoEmail)) {
      form.setFieldValue('work_email', selectedUser.email);
      lastAutoEmail = selectedUser.email;
    }
  }

  function employmentTypeLabel(value: string): string {
    switch (value) {
      case 'full_time': return m.dashboard_full_time();
      case 'part_time': return m.dashboard_part_time();
      case 'contractor': return m.dashboard_contractor();
      case 'intern': return m.dashboard_intern();
      default: return m.dashboard_status_unknown();
    }
  }

  async function submitEdit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (editPending) return;
    submitError = '';
    editPending = true;
    try {
      await onUpdate?.({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        job_title: jobTitle.trim(),
        work_email: workEmail.trim(),
        work_phone: workPhone.trim() || null,
        employment_type: employmentType,
        employment_status: employmentStatus,
      });
      onCancel();
    } catch (reason) {
      submitError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
    } finally {
      editPending = false;
    }
  }

  function submitCreate(event: SubmitEvent): void {
    event.preventDefault();
    event.stopPropagation();
    void form.handleSubmit();
  }
</script>

{#if mode === 'edit'}
  <form id="employee-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submitEdit}>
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
      {#if submitError}
        <p class="m-0 text-xs text-destructive" role="alert">{submitError}</p>
      {/if}
    </div>
    <SheetFooter class="shrink-0 flex-row justify-end gap-2 border-t border-border bg-popover px-4 py-3">
      <Button type="button" variant="outline" size="sm" disabled={editPending} onclick={onCancel}>
        {m.dashboard_cancel()}
      </Button>
      <Button type="submit" form="employee-form" size="sm" loading={editPending}>
        {m.dashboard_save_changes()}
      </Button>
    </SheetFooter>
  </form>
{:else}
  <form id="employee-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submitCreate}>
    <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
      {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
      <form.Field name="user_id">
        {#snippet children(field)}
          <FormField label={m.dashboard_platform_user()} id="employee-user" error={getFieldError(field.state.meta.errors)} description={users.length === 0 ? m.dashboard_no_available_users() : undefined}>
            <Select type="single" value={field.state.value} items={users} disabled={users.length === 0} onValueChange={(value) => {
              const nextValue = value ?? '';
              field.handleChange(nextValue);
              handleUserChange(nextValue);
            }}>
              <SelectTrigger id="employee-user" class="w-full">
                <span>{users.find((item) => item.value === field.state.value)?.label ?? m.dashboard_select_platform_user()}</span>
              </SelectTrigger>
              <SelectContent>
                {#each users as item (item.value)}
                  <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
                {/each}
              </SelectContent>
            </Select>
          </FormField>
        {/snippet}
      </form.Field>
      <div class="grid gap-4 sm:grid-cols-2">
        <form.Field name="employee_number">
          {#snippet children(field)}
            <FormField label={m.dashboard_employee_number()} id="employee-number" error={getFieldError(field.state.meta.errors)}>
              <Input id="employee-number" required value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
            </FormField>
          {/snippet}
        </form.Field>
        <form.Field name="job_title">
          {#snippet children(field)}
            <FormField label={m.dashboard_column_role()} id="employee-title" error={getFieldError(field.state.meta.errors)}>
              <Input id="employee-title" required value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
            </FormField>
          {/snippet}
        </form.Field>
      </div>
      <form.Field name="work_email">
        {#snippet children(field)}
          <FormField label={m.dashboard_column_work_email()} id="employee-email" error={getFieldError(field.state.meta.errors)}>
            <Input id="employee-email" type="email" required value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
      <div class="grid gap-4 sm:grid-cols-2">
        <form.Field name="hire_date">
          {#snippet children(field)}
            <FormField label={m.dashboard_column_hired()} id="employee-hire-date" error={getFieldError(field.state.meta.errors)}>
              <Input id="employee-hire-date" type="date" required value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
            </FormField>
          {/snippet}
        </form.Field>
        <form.Field name="employment_type">
          {#snippet children(field)}
            <FormField label={m.dashboard_employment_type()} id="employee-type" error={getFieldError(field.state.meta.errors)}>
              <Select type="single" value={field.state.value} items={typeItems} onValueChange={(value) => {
                if (value === 'full_time' || value === 'part_time' || value === 'contractor' || value === 'intern') field.handleChange(value);
              }}>
                <SelectTrigger id="employee-type" class="w-full"><span>{employmentTypeLabel(field.state.value)}</span></SelectTrigger>
                <SelectContent>
                  {#each typeItems as item (item.value)}
                    <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
                  {/each}
                </SelectContent>
              </Select>
            </FormField>
          {/snippet}
        </form.Field>
      </div>
      <form.Field name="department_id">
        {#snippet children(field)}
          <FormField label={m.dashboard_column_department()} id="employee-department">
            <Select type="single" value={field.state.value} items={departments} onValueChange={(value) => field.handleChange(value ?? '')}>
              <SelectTrigger id="employee-department" class="w-full"><span>{departments.find((item) => item.value === field.state.value)?.label ?? m.dashboard_no_department()}</span></SelectTrigger>
              <SelectContent>
                <SelectItem value="" label={m.dashboard_no_department()}>{m.dashboard_no_department()}</SelectItem>
                {#each departments as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
              </SelectContent>
            </Select>
          </FormField>
        {/snippet}
      </form.Field>
    </div>
    <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
      <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
      <Button type="submit" form="employee-form" loading={form.state.isSubmitting} loadingLabel={m.dashboard_creating_employee()}>{m.dashboard_create_employee()}</Button>
    </SheetFooter>
  </form>
{/if}
