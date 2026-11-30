<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { Textarea } from '@mulverse/ui/components/ui/textarea';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import {
    createLimitSchema,
    type CreateLimitFormInput,
    type CreateLimitFormValues,
  } from '#lib/schemas.js';

  type Props = {
    onSubmit: (values: CreateLimitFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let { onSubmit, onCancel }: Props = $props();
  let submitError = $state('');
  const defaultValues: CreateLimitFormInput = {
    name: '',
    stable_key: '',
    description: '',
    unit: '',
  };
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: createLimitSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit(createLimitSchema.parse(value));
        onCancel();
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
      }
    },
  }));

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    event.stopPropagation();
    void form.handleSubmit();
  }
</script>

<form id="limit-definition-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <form.Field name="name">
      {#snippet children(field)}
        <FormField label={m.dashboard_name()} id="limit-name" error={getFieldError(field.state.meta.errors)}>
          <Input id="limit-name" required minlength={2} value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="stable_key">
      {#snippet children(field)}
        <FormField label={m.dashboard_stable_key()} id="limit-key" error={getFieldError(field.state.meta.errors)}>
          <Input id="limit-key" required minlength={2} value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="unit">
      {#snippet children(field)}
        <FormField label={m.dashboard_limit_unit()} id="limit-unit" description={m.dashboard_optional()}>
          <Input id="limit-unit" value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="description">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_description()} id="limit-description" description={m.dashboard_optional()}>
          <Textarea id="limit-description" rows={3} value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="limit-definition-form" loading={form.state.isSubmitting}>{m.dashboard_create_limit()}</Button>
  </SheetFooter>
</form>
