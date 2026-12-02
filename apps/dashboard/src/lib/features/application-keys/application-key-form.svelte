<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { untrack } from 'svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import { applicationKeyFormSchema, type ApplicationKeyFormValues } from '#lib/schemas.js';
  import FormField from '#lib/shared/components/form-field.svelte';

  type Option = { value: string; label: string };
  type PlanOption = Option & { edition_id: string };
  type Props = {
    applicationId: string;
    mode: 'create' | 'edit';
    customers: Option[];
    editions: Option[];
    plans: PlanOption[];
    loadingOptions: boolean;
    optionsError: boolean;
    initialValues?: Partial<ApplicationKeyFormValues>;
    onSubmit: (values: ApplicationKeyFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let {
    applicationId,
    mode,
    customers,
    editions,
    plans,
    loadingOptions,
    optionsError,
    initialValues = {},
    onSubmit,
    onCancel,
  }: Props = $props();
  let submitError = $state('');
  const defaultValues = untrack(() => ({
    mode,
    application_id: applicationId,
    key_type: initialValues.key_type ?? 'redeemable',
    issued_to_customer_id: initialValues.issued_to_customer_id ?? '',
    edition_id: initialValues.edition_id ?? '',
    plan_id: initialValues.plan_id ?? '',
    ...(initialValues.validity_days !== undefined
      ? { validity_days: initialValues.validity_days }
      : {}),
    ...(initialValues.license_validity_days !== undefined
      ? { license_validity_days: initialValues.license_validity_days }
      : {}),
    ...(initialValues.quantity !== undefined
      ? { quantity: initialValues.quantity }
      : {}),
    expires_at: initialValues.expires_at ?? '',
  }));
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: applicationKeyFormSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit(value);
        onCancel();
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : m.dashboard_key_options_error();
      }
    },
  }));

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    event.stopPropagation();
    void form.handleSubmit();
  }
</script>

<form id="application-key-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  {#if optionsError}
    <div class="m-4 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{m.dashboard_key_options_error()}</div>
  {:else if loadingOptions}
    <div class="grid flex-1 content-start gap-4 p-4" aria-label={m.dashboard_loading_applications()} aria-busy="true">
      {#each [1, 2, 3, 4] as item (item)}
        <div class="grid gap-2"><div class="h-4 w-24 animate-pulse rounded bg-muted"></div><div class="h-9 animate-pulse rounded-md border border-border bg-muted"></div></div>
      {/each}
    </div>
  {:else}
    <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
      {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
      {#if mode === 'create'}
        <form.Field name="key_type">
          {#snippet children(field)}
            <FormField label={m.dashboard_key_type()} id="key-type" error={getFieldError(field.state.meta.errors)}>
              <Select type="single" value={field.state.value} items={[
                { value: 'redeemable', label: m.dashboard_redeemable_key() },
                { value: 'customer_bound', label: m.dashboard_customer_bound_key() },
              ]} onValueChange={(value) => field.handleChange(value === 'customer_bound' ? 'customer_bound' : 'redeemable')}>
                <SelectTrigger id="key-type" class="w-full"><span>{field.state.value === 'redeemable' ? m.dashboard_redeemable_key() : m.dashboard_customer_bound_key()}</span></SelectTrigger>
                <SelectContent>
                  <SelectItem value="redeemable" label={m.dashboard_redeemable_key()}>{m.dashboard_redeemable_key()}</SelectItem>
                  <SelectItem value="customer_bound" label={m.dashboard_customer_bound_key()}>{m.dashboard_customer_bound_key()}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          {/snippet}
        </form.Field>
      {/if}

      <form.Field name="issued_to_customer_id">
        {#snippet children(field)}
          {#if mode === 'edit' || form.state.values.key_type === 'customer_bound'}
            <FormField label={m.dashboard_column_customer()} id="key-customer" error={getFieldError(field.state.meta.errors)}>
              <Select type="single" value={field.state.value} items={customers} onValueChange={(value) => field.handleChange(value ?? '')}>
                <SelectTrigger id="key-customer" class="w-full"><span>{customers.find((item) => item.value === field.state.value)?.label ?? m.dashboard_select_customer()}</span></SelectTrigger>
                <SelectContent>
                  {#each customers as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
                </SelectContent>
              </Select>
              {#if customers.length === 0}<p class="m-0 text-xs text-muted-foreground">{m.dashboard_no_customers()}</p>{/if}
            </FormField>
          {/if}
        {/snippet}
      </form.Field>

      {#if mode === 'create'}
        <div class="grid gap-4 sm:grid-cols-2">
          <form.Field name="edition_id">
            {#snippet children(field)}
              <FormField label={m.dashboard_column_edition()} id="key-edition" error={getFieldError(field.state.meta.errors)}>
                <Select type="single" value={field.state.value} items={editions} onValueChange={(value) => {
                  const editionId = value ?? '';
                  field.handleChange(editionId);
                  if (form.state.values.plan_id && !plans.some((plan) => plan.value === form.state.values.plan_id && plan.edition_id === editionId)) form.setFieldValue('plan_id', '');
                }}>
                  <SelectTrigger id="key-edition" class="w-full"><span>{editions.find((item) => item.value === field.state.value)?.label ?? m.dashboard_select_edition()}</span></SelectTrigger>
                  <SelectContent>
                    {#each editions as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
                  </SelectContent>
                </Select>
                {#if editions.length === 0}<p class="m-0 text-xs text-muted-foreground">{m.dashboard_no_editions()}</p>{/if}
              </FormField>
            {/snippet}
          </form.Field>
          <form.Field name="plan_id">
            {#snippet children(field)}
              <FormField label={m.dashboard_column_plan()} id="key-plan" error={getFieldError(field.state.meta.errors)}>
                <Select type="single" value={field.state.value} items={plans.filter((plan) => !form.state.values.edition_id || plan.edition_id === form.state.values.edition_id)} onValueChange={(value) => {
                  const planId = value ?? '';
                  field.handleChange(planId);
                  const plan = plans.find((item) => item.value === planId);
                  if (plan) form.setFieldValue('edition_id', plan.edition_id);
                }}>
                  <SelectTrigger id="key-plan" class="w-full"><span>{plans.find((item) => item.value === field.state.value)?.label ?? m.dashboard_select_plan()}</span></SelectTrigger>
                  <SelectContent>
                    {#each plans.filter((plan) => !form.state.values.edition_id || plan.edition_id === form.state.values.edition_id) as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
                  </SelectContent>
                </Select>
                {#if plans.length === 0}<p class="m-0 text-xs text-muted-foreground">{m.dashboard_no_plans()}</p>{/if}
              </FormField>
            {/snippet}
          </form.Field>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <form.Field name="validity_days">
            {#snippet children(field)}
              <FormField label={m.dashboard_key_validity_days()} id="key-validity" error={getFieldError(field.state.meta.errors)}>
                <Input id="key-validity" type="number" min="1" step="1" value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value ? Number(event.currentTarget.value) : undefined)} onblur={field.handleBlur} />
              </FormField>
            {/snippet}
          </form.Field>
          <form.Field name="license_validity_days">
            {#snippet children(field)}
              <FormField label={m.dashboard_license_validity_days()} id="license-validity" error={getFieldError(field.state.meta.errors)}>
                <Input id="license-validity" type="number" min="1" step="1" value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value ? Number(event.currentTarget.value) : undefined)} onblur={field.handleBlur} />
              </FormField>
            {/snippet}
          </form.Field>
        </div>
        <form.Field name="quantity">
          {#snippet children(field)}
            <FormField label={m.dashboard_key_quantity()} id="key-quantity" error={getFieldError(field.state.meta.errors)}>
              <Input id="key-quantity" type="number" min="1" max="500" step="1" value={field.state.value ?? 1} oninput={(event) => field.handleChange(event.currentTarget.value ? Number(event.currentTarget.value) : undefined)} onblur={field.handleBlur} />
            </FormField>
          {/snippet}
        </form.Field>
      {:else}
        <form.Field name="expires_at">
          {#snippet children(field)}
            <FormField label={m.dashboard_key_expires()} id="key-expiration" error={getFieldError(field.state.meta.errors)}>
              <Input id="key-expiration" type="datetime-local" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
            </FormField>
          {/snippet}
        </form.Field>
      {/if}
    </div>
    <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
      <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
      {#if mode === 'create'}
        <Button type="submit" form="application-key-form" loading={form.state.isSubmitting} loadingLabel={m.dashboard_generating_key()}>{m.dashboard_generate_key()}</Button>
      {:else}
        <Button type="submit" form="application-key-form" loading={form.state.isSubmitting} loadingLabel={m.dashboard_updating_key()}>{m.dashboard_update_key()}</Button>
      {/if}
    </SheetFooter>
  {/if}
</form>
