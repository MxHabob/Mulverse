<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { Textarea } from '@mulverse/ui/components/ui/textarea';
  import { untrack } from 'svelte';
  import FormField from '#lib/shared/components/form-field.svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import { createEntityFormSchema, type CreateEntityFormValues } from '#lib/schemas.js';

  type Props = {
    kind: 'applications' | 'customers';
    onSubmit: (values: CreateEntityFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let { kind, onSubmit, onCancel }: Props = $props();
  let submitError = $state('');
  const defaultValues = untrack(() => ({
    kind,
    name: '',
    slug: '',
    stable_key: '',
    description: '',
  }));
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: createEntityFormSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit(value);
        onCancel();
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : m.dashboard_create_entity_error();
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
    const normalized = value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    form.setFieldValue('slug', normalized);
    if (kind === 'applications') {
      form.setFieldValue('stable_key', normalized.replace(/-/g, '_').toUpperCase());
    }
  }
</script>

<form id="create-entity-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <form.Field name="name">
      {#snippet children(field)}
        <FormField label={m.dashboard_name()} id="entity-name" error={getFieldError(field.state.meta.errors)}>
          <Input id="entity-name" required minlength={2} autofocus value={field.state.value} oninput={(event) => updateName(event.currentTarget.value, field.handleChange)} onblur={field.handleBlur} placeholder={kind === 'applications' ? 'Acme Desktop' : 'Acme Inc.'} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="slug">
      {#snippet children(field)}
        <FormField label={m.dashboard_slug()} id="entity-slug" error={getFieldError(field.state.meta.errors)}>
          <Input id="entity-slug" required minlength={2} pattern="[a-z0-9-]+" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} placeholder="acme-desktop" />
        </FormField>
      {/snippet}
    </form.Field>
    {#if kind === 'applications'}
      <form.Field name="stable_key">
        {#snippet children(field)}
          <FormField label={m.dashboard_stable_key()} id="entity-key" error={getFieldError(field.state.meta.errors)}>
            <Input id="entity-key" required minlength={2} pattern="[A-Za-z0-9_.-]+" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} placeholder="ACME_DESKTOP" />
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="description">
        {#snippet children(field)}
          <FormField label={m.dashboard_column_description()} id="entity-description" description={m.dashboard_optional()}>
            <Textarea id="entity-description" rows={3} class="min-h-[72px] resize-y" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} placeholder={m.dashboard_application_description_placeholder()} />
          </FormField>
        {/snippet}
      </form.Field>
      <p class="m-0 text-xs leading-relaxed text-muted-foreground">{m.dashboard_application_type_note()}</p>
    {/if}
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="create-entity-form" loading={form.state.isSubmitting} loadingLabel={m.dashboard_creating()}>
      {kind === 'applications' ? m.dashboard_create_application() : m.dashboard_create_customer()}
    </Button>
  </SheetFooter>
</form>
