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
    createPlanSchema,
    type CreatePlanFormInput,
    type CreatePlanFormValues,
  } from '#lib/schemas.js';

  type Option = { value: string; label: string };
  type Props = {
    editions: Option[];
    onSubmit: (values: CreatePlanFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let { editions, onSubmit, onCancel }: Props = $props();
  let submitError = $state('');
  const defaultValues: CreatePlanFormInput = {
      edition_id: '',
      name: '',
      stable_key: '',
      description: '',
      display_order: 0,
      entitlements: [],
      limits: [],
    };
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: createPlanSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit(createPlanSchema.parse(value));
        onCancel();
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : 'Could not create plan.';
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
    const stableKey = value.trim().replace(/[^A-Za-z0-9_.-]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();
    form.setFieldValue('stable_key', stableKey);
  }
</script>

<form id="create-plan-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    {#if editions.length === 0}<p class="m-0 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">{m.dashboard_no_editions()}</p>{/if}
    <form.Field name="edition_id">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_edition()} id="plan-edition" error={getFieldError(field.state.meta.errors)}>
          <Select type="single" value={field.state.value} items={editions} onValueChange={(value) => field.handleChange(value ?? '')}>
            <SelectTrigger id="plan-edition" class="w-full"><span>{editions.find((item) => item.value === field.state.value)?.label ?? m.dashboard_select_edition()}</span></SelectTrigger>
            <SelectContent>
              {#each editions as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
            </SelectContent>
          </Select>
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="name">
      {#snippet children(field)}
        <FormField label={m.dashboard_name()} id="plan-name" error={getFieldError(field.state.meta.errors)}>
          <Input id="plan-name" required minlength={2} autofocus value={field.state.value} oninput={(event) => updateName(event.currentTarget.value, field.handleChange)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="stable_key">
      {#snippet children(field)}
        <FormField label={m.dashboard_stable_key()} id="plan-key" error={getFieldError(field.state.meta.errors)}>
          <Input id="plan-key" required minlength={2} value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="description">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_description()} id="plan-description" description={m.dashboard_optional()}>
          <Textarea id="plan-description" rows={3} class="min-h-[72px] resize-y" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="display_order">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_order()} id="plan-order" error={getFieldError(field.state.meta.errors)}>
          <Input id="plan-order" type="number" min="0" step="1" value={field.state.value} oninput={(event) => field.handleChange(Number(event.currentTarget.value))} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="create-plan-form" loading={form.state.isSubmitting} loadingLabel="Creating plan">Create plan</Button>
  </SheetFooter>
</form>
