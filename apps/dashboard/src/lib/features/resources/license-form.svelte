<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { untrack } from 'svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import {
    createLicenseSchema,
    type CreateLicenseFormInput,
    type CreateLicenseFormValues,
  } from '#lib/schemas.js';

  type Option = { value: string; label: string };
  type PlanOption = Option & { edition_id: string };
  type Props = {
    applicationId: string;
    customers: Option[];
    keys: Option[];
    editions: Option[];
    plans: PlanOption[];
    onSubmit: (values: CreateLicenseFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let { applicationId, customers, keys, editions, plans, onSubmit, onCancel }: Props = $props();
  let submitError = $state('');
  const defaultValues: CreateLicenseFormInput = untrack(() => ({
      application_id: applicationId,
      customer_id: '',
      application_key_id: '',
      edition_id: '',
      plan_id: '',
      limits: [],
      offline_allowed: true,
      offline_grace_period_days: 14,
      valid_from: '',
      valid_until: '',
  }));
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: createLicenseSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        const parsed = createLicenseSchema.parse(value);
        await onSubmit({
          ...parsed,
          valid_from: parsed.valid_from ? new Date(parsed.valid_from).toISOString() : undefined,
          valid_until: parsed.valid_until ? new Date(parsed.valid_until).toISOString() : undefined,
        });
        onCancel();
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : 'Could not create license.';
      }
    },
  }));

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    event.stopPropagation();
    void form.handleSubmit();
  }
</script>

<form id="create-license-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <form.Field name="customer_id">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_customer()} id="license-customer" error={getFieldError(field.state.meta.errors)}>
          <Select type="single" value={field.state.value} items={customers} onValueChange={(value) => field.handleChange(value ?? '')}>
            <SelectTrigger id="license-customer" class="w-full"><span>{customers.find((item) => item.value === field.state.value)?.label ?? m.dashboard_select_customer()}</span></SelectTrigger>
            <SelectContent>
              {#each customers as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
            </SelectContent>
          </Select>
          {#if customers.length === 0}<p class="m-0 text-xs text-muted-foreground">{m.dashboard_no_customers()}</p>{/if}
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="application_key_id">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_key()} id="license-key" error={getFieldError(field.state.meta.errors)}>
          <Select type="single" value={field.state.value} items={keys} onValueChange={(value) => field.handleChange(value ?? '')}>
            <SelectTrigger id="license-key" class="w-full"><span>{keys.find((item) => item.value === field.state.value)?.label ?? 'Select an application key'}</span></SelectTrigger>
            <SelectContent>
              {#each keys as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
            </SelectContent>
          </Select>
          {#if keys.length === 0}<p class="m-0 text-xs text-muted-foreground">Create an application key before issuing a license.</p>{/if}
        </FormField>
      {/snippet}
    </form.Field>
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="edition_id">
        {#snippet children(field)}
          <FormField label={m.dashboard_column_edition()} id="license-edition">
            <Select type="single" value={field.state.value} items={editions} onValueChange={(value) => {
              const editionId = value ?? '';
              field.handleChange(editionId);
              if (form.state.values.plan_id && !plans.some((plan) => plan.value === form.state.values.plan_id && plan.edition_id === editionId)) form.setFieldValue('plan_id', '');
            }}>
              <SelectTrigger id="license-edition" class="w-full"><span>{editions.find((item) => item.value === field.state.value)?.label ?? m.dashboard_select_edition()}</span></SelectTrigger>
              <SelectContent>
                {#each editions as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
              </SelectContent>
            </Select>
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="plan_id">
        {#snippet children(field)}
          <FormField label={m.dashboard_column_plan()} id="license-plan">
            <Select type="single" value={field.state.value} items={plans.filter((plan) => !form.state.values.edition_id || plan.edition_id === form.state.values.edition_id)} onValueChange={(value) => {
              const planId = value ?? '';
              field.handleChange(planId);
              const plan = plans.find((item) => item.value === planId);
              if (plan) form.setFieldValue('edition_id', plan.edition_id);
            }}>
              <SelectTrigger id="license-plan" class="w-full"><span>{plans.find((item) => item.value === field.state.value)?.label ?? m.dashboard_select_plan()}</span></SelectTrigger>
              <SelectContent>
                {#each plans.filter((plan) => !form.state.values.edition_id || plan.edition_id === form.state.values.edition_id) as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
              </SelectContent>
            </Select>
          </FormField>
        {/snippet}
      </form.Field>
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="valid_from">
        {#snippet children(field)}
          <FormField label="Valid from" id="license-valid-from" description={m.dashboard_optional()} error={getFieldError(field.state.meta.errors)}>
            <Input id="license-valid-from" type="datetime-local" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="valid_until">
        {#snippet children(field)}
          <FormField label={m.dashboard_column_valid_until()} id="license-valid-until" description={m.dashboard_optional()} error={getFieldError(field.state.meta.errors)}>
            <Input id="license-valid-until" type="datetime-local" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
    </div>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="create-license-form" disabled={!customers.length || !keys.length} loading={form.state.isSubmitting} loadingLabel="Creating license">Create license</Button>
  </SheetFooter>
</form>
