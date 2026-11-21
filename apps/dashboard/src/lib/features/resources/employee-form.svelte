<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import {
    createEmployeeSchema,
    type CreateEmployeeFormInput,
    type CreateEmployeeFormValues,
  } from '#lib/schemas.js';

  type Option = { value: string; label: string };
  type Props = {
    departments: Option[];
    onSubmit: (values: CreateEmployeeFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let { departments, onSubmit, onCancel }: Props = $props();
  let submitError = $state('');
  const defaultValues: CreateEmployeeFormInput = {
      employee_number: '',
      first_name: '',
      last_name: '',
      work_email: '',
      job_title: '',
      hire_date: new Date().toISOString().slice(0, 10),
      employment_type: 'full_time',
      department_id: '',
    };
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: createEmployeeSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit(createEmployeeSchema.parse(value));
        onCancel();
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : 'Could not create employee.';
      }
    },
  }));

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    event.stopPropagation();
    void form.handleSubmit();
  }
</script>

<form id="create-employee-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="first_name">
        {#snippet children(field)}
          <FormField label="First name" id="employee-first-name" error={getFieldError(field.state.meta.errors)}>
            <Input id="employee-first-name" required autofocus value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="last_name">
        {#snippet children(field)}
          <FormField label="Last name" id="employee-last-name" error={getFieldError(field.state.meta.errors)}>
            <Input id="employee-last-name" required value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="employee_number">
        {#snippet children(field)}
          <FormField label="Employee number" id="employee-number" error={getFieldError(field.state.meta.errors)}>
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
          <FormField label="Employment type" id="employee-type" error={getFieldError(field.state.meta.errors)}>
            <Select type="single" value={field.state.value} items={[
              { value: 'full_time', label: 'Full time' },
              { value: 'part_time', label: 'Part time' },
              { value: 'contractor', label: 'Contractor' },
              { value: 'intern', label: 'Intern' },
            ]} onValueChange={(value) => {
              if (value === 'full_time' || value === 'part_time' || value === 'contractor' || value === 'intern') field.handleChange(value);
            }}>
              <SelectTrigger id="employee-type" class="w-full"><span>{field.state.value.replace('_', ' ')}</span></SelectTrigger>
              <SelectContent>
                <SelectItem value="full_time" label="Full time">Full time</SelectItem>
                <SelectItem value="part_time" label="Part time">Part time</SelectItem>
                <SelectItem value="contractor" label="Contractor">Contractor</SelectItem>
                <SelectItem value="intern" label="Intern">Intern</SelectItem>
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
            <SelectTrigger id="employee-department" class="w-full"><span>{departments.find((item) => item.value === field.state.value)?.label ?? 'No department'}</span></SelectTrigger>
            <SelectContent>
              <SelectItem value="" label="No department">No department</SelectItem>
              {#each departments as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
            </SelectContent>
          </Select>
        </FormField>
      {/snippet}
    </form.Field>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="create-employee-form" loading={form.state.isSubmitting} loadingLabel="Creating employee">Create employee</Button>
  </SheetFooter>
</form>
