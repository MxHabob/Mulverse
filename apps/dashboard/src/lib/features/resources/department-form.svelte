<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import type { DepartmentStatus, UpdateDepartmentRequest } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
  } from '@mulverse/ui/components/ui/select';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { Textarea } from '@mulverse/ui/components/ui/textarea';
  import { untrack } from 'svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import {
    createDepartmentSchema,
    type CreateDepartmentFormInput,
    type CreateDepartmentFormValues,
  } from '#lib/schemas.js';

  type Props = {
    mode?: 'create' | 'edit';
    initialValues?: {
      name: string;
      description: string;
      status: DepartmentStatus;
    };
    onSubmit?: (values: CreateDepartmentFormValues) => Promise<void>;
    onUpdate?: (values: UpdateDepartmentRequest) => Promise<void>;
    onCancel: () => void;
  };

  let {
    mode = 'create',
    initialValues,
    onSubmit,
    onUpdate,
    onCancel,
  }: Props = $props();

  let submitError = $state('');
  let editName = $state(untrack(() => initialValues?.name ?? ''));
  let editDescription = $state(untrack(() => initialValues?.description ?? ''));
  let editStatus = $state<DepartmentStatus>(untrack(() => initialValues?.status ?? 'active'));
  let editPending = $state(false);

  $effect(() => {
    if (mode === 'edit' && initialValues) {
      editName = initialValues.name;
      editDescription = initialValues.description;
      editStatus = initialValues.status;
      submitError = '';
    }
  });

  const statusItems = $derived([
    { value: 'active', label: m.dashboard_active() },
    { value: 'disabled', label: m.dashboard_disabled() },
  ]);
  const selectedStatusLabel = $derived(
    statusItems.find((item) => item.value === editStatus)?.label ?? editStatus,
  );

  const defaultValues: CreateDepartmentFormInput = { name: '', code: '', description: '' };
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: createDepartmentSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit?.(createDepartmentSchema.parse(value));
        onCancel();
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
      }
    },
  }));

  async function submitEdit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (editPending) return;
    submitError = '';
    editPending = true;
    try {
      await onUpdate?.({
        name: editName.trim(),
        description: editDescription.trim() || null,
        status: editStatus,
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
  <form id="department-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submitEdit}>
    <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
      <div class="flex flex-col gap-1.5">
        <Label for="dept-name">{m.dashboard_column_name()}</Label>
        <Input id="dept-name" bind:value={editName} required />
      </div>
      <div class="flex flex-col gap-1.5">
        <Label for="dept-desc">{m.dashboard_column_description()}</Label>
        <Input id="dept-desc" bind:value={editDescription} />
      </div>
      <div class="flex flex-col gap-1.5">
        <Label>{m.dashboard_column_status()}</Label>
        <Select type="single" bind:value={editStatus} items={statusItems}>
          <SelectTrigger class="w-full">{selectedStatusLabel}</SelectTrigger>
          <SelectContent>
            {#each statusItems as item (item.value)}
              <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
            {/each}
          </SelectContent>
        </Select>
      </div>
      {#if submitError}
        <p class="m-0 text-xs text-destructive" role="alert">{submitError}</p>
      {/if}
    </div>
    <SheetFooter class="shrink-0 flex-row justify-end gap-2 border-t border-border bg-popover px-4 py-3">
      <Button type="button" variant="outline" size="sm" disabled={editPending} onclick={onCancel}>
        {m.dashboard_cancel()}
      </Button>
      <Button type="submit" form="department-form" size="sm" loading={editPending}>
        {m.dashboard_save_changes()}
      </Button>
    </SheetFooter>
  </form>
{:else}
  <form id="department-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submitCreate}>
    <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
      {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
      <form.Field name="name">
        {#snippet children(field)}
          <FormField label={m.dashboard_department_name()} id="department-name" error={getFieldError(field.state.meta.errors)}>
            <Input id="department-name" required minlength={2} autofocus value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="code">
        {#snippet children(field)}
          <FormField label={m.dashboard_department_code()} id="department-code" error={getFieldError(field.state.meta.errors)}>
            <Input id="department-code" required minlength={2} value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="description">
        {#snippet children(field)}
          <FormField label={m.dashboard_column_description()} id="department-description" description={m.dashboard_optional()}>
            <Textarea id="department-description" rows={3} class="min-h-[72px] resize-y" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
    </div>
    <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
      <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
      <Button type="submit" form="department-form" loading={form.state.isSubmitting} loadingLabel={m.dashboard_creating_department()}>{m.dashboard_create_department()}</Button>
    </SheetFooter>
  </form>
{/if}
