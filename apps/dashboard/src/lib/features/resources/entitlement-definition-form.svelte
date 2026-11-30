<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { Textarea } from '@mulverse/ui/components/ui/textarea';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import {
    createEntitlementSchema,
    type CreateEntitlementFormInput,
    type CreateEntitlementFormValues,
  } from '#lib/schemas.js';

  type Props = {
    onSubmit: (values: CreateEntitlementFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let { onSubmit, onCancel }: Props = $props();
  let submitError = $state('');
  const defaultValues: CreateEntitlementFormInput = {
    name: '',
    stable_key: '',
    entitlement_type: 'boolean',
    description: '',
  };
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: createEntitlementSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit(createEntitlementSchema.parse(value));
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

<form id="entitlement-definition-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <form.Field name="name">
      {#snippet children(field)}
        <FormField label={m.dashboard_name()} id="entitlement-name" error={getFieldError(field.state.meta.errors)}>
          <Input id="entitlement-name" required minlength={2} value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="stable_key">
      {#snippet children(field)}
        <FormField label={m.dashboard_stable_key()} id="entitlement-key" error={getFieldError(field.state.meta.errors)}>
          <Input id="entitlement-key" required minlength={2} value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="entitlement_type">
      {#snippet children(field)}
        <FormField label={m.dashboard_entitlement_type()} id="entitlement-type" error={getFieldError(field.state.meta.errors)}>
          <Select type="single" value={field.state.value} items={[
            { value: 'boolean', label: m.dashboard_create_entitlement_type_boolean() },
            { value: 'tier', label: m.dashboard_create_entitlement_type_tier() },
          ]} onValueChange={(value) => field.handleChange(value === 'tier' ? 'tier' : 'boolean')}>
            <SelectTrigger id="entitlement-type" class="w-full"><span>{field.state.value === 'tier' ? m.dashboard_create_entitlement_type_tier() : m.dashboard_create_entitlement_type_boolean()}</span></SelectTrigger>
            <SelectContent>
              <SelectItem value="boolean" label={m.dashboard_create_entitlement_type_boolean()}>{m.dashboard_create_entitlement_type_boolean()}</SelectItem>
              <SelectItem value="tier" label={m.dashboard_create_entitlement_type_tier()}>{m.dashboard_create_entitlement_type_tier()}</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="description">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_description()} id="entitlement-description" description={m.dashboard_optional()}>
          <Textarea id="entitlement-description" rows={3} value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="entitlement-definition-form" loading={form.state.isSubmitting}>{m.dashboard_create_entitlement()}</Button>
  </SheetFooter>
</form>
