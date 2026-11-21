<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import type { Permission } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { Textarea } from '@mulverse/ui/components/ui/textarea';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import {
    createCustomerRoleSchema,
    type CreateCustomerRoleFormInput,
    type CreateCustomerRoleFormValues,
  } from '#lib/schemas.js';

  type Props = {
    mode?: 'create' | 'edit';
    initialValues?: Pick<CreateCustomerRoleFormValues, 'name' | 'slug' | 'description'>;
    permissions: Permission[];
    onSubmit: (values: CreateCustomerRoleFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let { mode = 'create', initialValues, permissions, onSubmit, onCancel }: Props = $props();
  let submitError = $state('');
  const defaultValues = $derived<CreateCustomerRoleFormInput>({
    name: initialValues?.name ?? '',
    slug: initialValues?.slug ?? '',
    description: initialValues?.description ?? '',
    permission_ids: [],
  });
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: createCustomerRoleSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit(createCustomerRoleSchema.parse(value));
        onCancel();
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : m.dashboard_customer_role_create_failed();
      }
    },
  }));

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    event.stopPropagation();
    void form.handleSubmit();
  }

  function updateName(value: string, handleChange: (value: string) => void): void {
    handleChange(value);
    if (mode === 'edit') return;
    form.setFieldValue('slug', value.trim().toLowerCase().replace(/[^a-z0-9_.-]+/g, '-').replace(/^-+|-+$/g, ''));
  }
</script>

<form id="customer-role-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <form.Field name="name">
      {#snippet children(field)}
        <FormField label={m.dashboard_customer_role_name()} id="customer-role-name" error={getFieldError(field.state.meta.errors)}>
          <Input id="customer-role-name" required minlength={2} autofocus value={field.state.value} oninput={(event) => updateName(event.currentTarget.value, field.handleChange)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="slug">
      {#snippet children(field)}
        <FormField label={m.dashboard_stable_key()} id="customer-role-slug" error={getFieldError(field.state.meta.errors)}>
          <Input id="customer-role-slug" required minlength={2} pattern="[a-z0-9_.-]+" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="description">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_description()} id="customer-role-description" description={m.dashboard_optional()}>
          <Textarea id="customer-role-description" rows={3} value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    {#if mode === 'create'}
      <form.Field name="permission_ids">
      {#snippet children(field)}
        <FormField label={m.dashboard_role_permissions()} id="customer-role-permissions" description={m.dashboard_role_permissions_help()}>
          <div class="grid max-h-52 gap-1 overflow-y-auto rounded-md border border-border p-2">
            {#each permissions as permission (permission.id)}
              {@const selected = field.state.value.includes(permission.id)}
              <button
                type="button"
                aria-pressed={selected}
                class={`flex items-start justify-between gap-3 rounded-sm px-2 py-1.5 text-start text-[11px] ${selected ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/60'}`}
                onclick={() => field.handleChange(
                  selected
                    ? field.state.value.filter((id) => id !== permission.id)
                    : [...field.state.value, permission.id],
                )}
              >
                <span>{permission.resource} · {permission.action}</span>
                <span class="shrink-0">{permission.scope}</span>
              </button>
            {/each}
          </div>
        </FormField>
      {/snippet}
      </form.Field>
    {/if}
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="customer-role-form" loading={form.state.isSubmitting}>{mode === 'edit' ? m.dashboard_save() : m.dashboard_create_role()}</Button>
  </SheetFooter>
</form>
