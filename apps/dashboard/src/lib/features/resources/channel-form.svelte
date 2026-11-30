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
    createChannelSchema,
    type CreateChannelFormInput,
    type CreateChannelFormValues,
  } from '#lib/schemas.js';

  type Props = {
    onSubmit: (values: CreateChannelFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let { onSubmit, onCancel }: Props = $props();
  let submitError = $state('');
  const defaultValues: CreateChannelFormInput = {
    name: '',
    stable_key: '',
    description: '',
    display_order: 0,
  };
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: createChannelSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit(createChannelSchema.parse(value));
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

  function updateName(value: string, handleChange: (value: string) => void): void {
    handleChange(value);
    form.setFieldValue('stable_key', value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  }
</script>

<form id="create-channel-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <form.Field name="name">
      {#snippet children(field)}
        <FormField label={m.dashboard_name()} id="channel-name" error={getFieldError(field.state.meta.errors)}>
          <Input id="channel-name" required minlength={2} autofocus value={field.state.value} oninput={(event) => updateName(event.currentTarget.value, field.handleChange)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="stable_key">
      {#snippet children(field)}
        <FormField label={m.dashboard_stable_key()} id="channel-key" error={getFieldError(field.state.meta.errors)}>
          <Input id="channel-key" required minlength={2} pattern="[a-z0-9_.-]+" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="description">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_description()} id="channel-description" description={m.dashboard_optional()}>
          <Textarea id="channel-description" rows={3} class="min-h-[72px] resize-y" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="display_order">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_order()} id="channel-order" error={getFieldError(field.state.meta.errors)}>
          <Input id="channel-order" type="number" min="0" step="1" value={field.state.value} oninput={(event) => field.handleChange(Number(event.currentTarget.value))} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="create-channel-form" loading={form.state.isSubmitting} loadingLabel={m.dashboard_creating_channel()}>{m.dashboard_create_channel()}</Button>
  </SheetFooter>
</form>
