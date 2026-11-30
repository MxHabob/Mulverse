<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import type { EntitlementDefinition, LimitDefinition } from '@mulverse/sdk';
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
  type KeyOption = Option & {
    status: string;
    issued_to_customer_id?: string | null;
    expires_at?: string | null;
    edition_id?: string | null;
    plan_id?: string | null;
  };
  type PlanOption = Option & {
    edition_id: string;
    status: string;
    entitlements: { entitlement_definition_id: string; granted: boolean; value?: string | null }[];
    limits: { limit_definition_id: string; max_value?: number | null }[];
  };
  type Props = {
    applicationId: string;
    customers: Option[];
    keys: KeyOption[];
    editions: Option[];
    plans: PlanOption[];
    entitlements: EntitlementDefinition[];
    limits: LimitDefinition[];
    onSubmit: (values: CreateLicenseFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let { applicationId, customers, keys, editions, plans, entitlements, limits, onSubmit, onCancel }: Props = $props();
  let submitError = $state('');
  const defaultValues: CreateLicenseFormInput = untrack(() => ({
      application_id: applicationId,
      customer_id: '',
      application_key_id: '',
      edition_id: '',
      plan_id: '',
      entitlements: [],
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
        const missingTier = entitlements.find((definition) =>
          definition.entitlement_type === 'tier'
          && parsed.entitlements.some((grant) =>
            grant.entitlement_definition_id === definition.id
            && grant.granted
            && !grant.value?.trim(),
          ),
        );
        if (missingTier) throw new Error(m.dashboard_tier_value_required());
        await onSubmit({
          ...parsed,
          valid_from: parsed.valid_from ? new Date(parsed.valid_from).toISOString() : undefined,
          valid_until: parsed.valid_until ? new Date(parsed.valid_until).toISOString() : undefined,
        });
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

  function setPlan(planId: string, handleChange: (value: string) => void): void {
    handleChange(planId);
    applyPlan(planId);
  }

  function applyPlan(planId: string): void {
    const plan = plans.find((item) => item.value === planId);
    if (!plan) {
      form.setFieldValue('entitlements', []);
      form.setFieldValue('limits', []);
      return;
    }
    form.setFieldValue('edition_id', plan.edition_id);
    form.setFieldValue('entitlements', plan.entitlements.map((item) => ({
      entitlement_definition_id: item.entitlement_definition_id,
      granted: item.granted,
      value: item.value ?? undefined,
    })));
    form.setFieldValue('limits', plan.limits.map((item) => ({
      limit_definition_id: item.limit_definition_id,
      max_value: item.max_value ?? null,
    })));
  }

  function availableKeys(): KeyOption[] {
    const customerId = form.state.values.customer_id;
    const now = Date.now();
    return keys.filter((key) =>
      key.status === 'issued'
      && key.issued_to_customer_id === customerId
      && (!key.expires_at || new Date(key.expires_at).getTime() > now)
      && (!key.plan_id || plans.some((plan) => plan.value === key.plan_id && plan.status === 'active')),
    );
  }

  function availablePlans(): PlanOption[] {
    const key = keys.find((item) => item.value === form.state.values.application_key_id);
    return plans.filter((plan) =>
      plan.status === 'active'
      &&
      (!form.state.values.edition_id || plan.edition_id === form.state.values.edition_id)
      && (!key?.edition_id || plan.edition_id === key.edition_id)
      && (!key?.plan_id || plan.value === key.plan_id),
    );
  }

  function availableEditions(): Option[] {
    const key = keys.find((item) => item.value === form.state.values.application_key_id);
    return editions.filter((edition) => !key?.edition_id || edition.value === key.edition_id);
  }

  function setCustomer(customerId: string, handleChange: (value: string) => void): void {
    handleChange(customerId);
    form.setFieldValue('application_key_id', '');
    form.setFieldValue('plan_id', '');
    form.setFieldValue('entitlements', []);
    form.setFieldValue('limits', []);
  }

  function setApplicationKey(keyId: string, handleChange: (value: string) => void): void {
    handleChange(keyId);
    const key = keys.find((item) => item.value === keyId);
    if (!key) return;
    form.setFieldValue('edition_id', key.edition_id ?? '');
    form.setFieldValue('plan_id', key.plan_id ?? '');
    applyPlan(key.plan_id ?? '');
  }

  function entitlementState(id: string): string {
    const grant = form.state.values.entitlements.find((item) => item.entitlement_definition_id === id);
    return grant ? grant.granted ? 'granted' : 'denied' : 'unconfigured';
  }

  function setEntitlementState(id: string, state: string): void {
    const existing = form.state.values.entitlements.find((item) => item.entitlement_definition_id === id);
    const next = form.state.values.entitlements.filter((item) => item.entitlement_definition_id !== id);
    if (state === 'granted' || state === 'denied') {
      next.push({
        entitlement_definition_id: id,
        granted: state === 'granted',
        value: state === 'granted' ? existing?.value : undefined,
      });
    }
    form.setFieldValue('entitlements', next);
  }

  function entitlementValue(id: string): string {
    return form.state.values.entitlements.find((item) => item.entitlement_definition_id === id)?.value ?? '';
  }

  function updateEntitlementValue(id: string, value: string): void {
    form.setFieldValue(
      'entitlements',
      form.state.values.entitlements.map((item) =>
        item.entitlement_definition_id === id ? { ...item, value } : item,
      ),
    );
  }

  function limitState(id: string): string {
    const grant = form.state.values.limits.find((item) => item.limit_definition_id === id);
    return !grant ? 'unconfigured' : grant.max_value === null ? 'unlimited' : 'limited';
  }

  function setLimitState(id: string, state: string): void {
    const existing = form.state.values.limits.find((item) => item.limit_definition_id === id);
    const next = form.state.values.limits.filter((item) => item.limit_definition_id !== id);
    if (state === 'unlimited') next.push({ limit_definition_id: id, max_value: null });
    if (state === 'limited') {
      next.push({ limit_definition_id: id, max_value: existing?.max_value ?? 0 });
    }
    form.setFieldValue('limits', next);
  }

  function updateLimitValue(id: string, value: string): void {
    const nextValue = Number(value);
    form.setFieldValue(
      'limits',
      form.state.values.limits.map((item) =>
        item.limit_definition_id === id
          ? { ...item, max_value: Number.isFinite(nextValue) ? nextValue : 0 }
          : item,
      ),
    );
  }

  const entitlementStateOptions = [
    { value: 'unconfigured', label: m.dashboard_plan_not_configured() },
    { value: 'granted', label: m.dashboard_plan_granted() },
    { value: 'denied', label: m.dashboard_plan_denied() },
  ];
  const limitStateOptions = [
    { value: 'unconfigured', label: m.dashboard_plan_not_configured() },
    { value: 'unlimited', label: m.dashboard_plan_unlimited() },
    { value: 'limited', label: m.dashboard_plan_limited() },
  ];
</script>

<form id="create-license-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <form.Field name="customer_id">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_customer()} id="license-customer" error={getFieldError(field.state.meta.errors)}>
          <Select type="single" value={field.state.value} items={customers} onValueChange={(value) => setCustomer(value ?? '', field.handleChange)}>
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
          <Select type="single" value={field.state.value} items={availableKeys()} onValueChange={(value) => setApplicationKey(value ?? '', field.handleChange)}>
            <SelectTrigger id="license-key" class="w-full"><span>{keys.find((item) => item.value === field.state.value)?.label ?? m.dashboard_select_application_key()}</span></SelectTrigger>
            <SelectContent>
              {#each availableKeys() as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
            </SelectContent>
          </Select>
          {#if availableKeys().length === 0}<p class="m-0 text-xs text-muted-foreground">{m.dashboard_no_available_key()}</p>{/if}
        </FormField>
      {/snippet}
    </form.Field>
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="edition_id">
        {#snippet children(field)}
          <FormField label={m.dashboard_column_edition()} id="license-edition">
            <Select type="single" value={field.state.value} items={availableEditions()} onValueChange={(value) => {
              const editionId = value ?? '';
              field.handleChange(editionId);
              if (form.state.values.plan_id && !plans.some((plan) => plan.value === form.state.values.plan_id && plan.edition_id === editionId)) {
                form.setFieldValue('plan_id', '');
                form.setFieldValue('entitlements', []);
                form.setFieldValue('limits', []);
              }
            }}>
              <SelectTrigger id="license-edition" class="w-full"><span>{editions.find((item) => item.value === field.state.value)?.label ?? m.dashboard_select_edition()}</span></SelectTrigger>
              <SelectContent>
                {#each availableEditions() as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
              </SelectContent>
            </Select>
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="plan_id">
        {#snippet children(field)}
          <FormField label={m.dashboard_column_plan()} id="license-plan">
            <Select type="single" value={field.state.value} items={availablePlans()} onValueChange={(value) => setPlan(value ?? '', field.handleChange)}>
              <SelectTrigger id="license-plan" class="w-full"><span>{plans.find((item) => item.value === field.state.value)?.label ?? m.dashboard_select_plan()}</span></SelectTrigger>
              <SelectContent>
                {#each availablePlans() as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
              </SelectContent>
            </Select>
          </FormField>
        {/snippet}
      </form.Field>
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="valid_from">
        {#snippet children(field)}
          <FormField label={m.dashboard_valid_from()} id="license-valid-from" description={m.dashboard_optional()} error={getFieldError(field.state.meta.errors)}>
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
    <section class="grid gap-3 border-t border-border pt-4">
      <div class="grid gap-1">
        <h3 class="m-0 text-sm font-semibold">{m.dashboard_plan_entitlements()}</h3>
        <p class="m-0 text-xs text-muted-foreground">{m.dashboard_license_overrides_help()}</p>
      </div>
      {#each entitlements as item (item.id)}
        <div class="grid gap-2 rounded-md border border-border p-3">
          <div class="min-w-0">
            <p class="m-0 truncate text-sm font-medium">{item.name}</p>
            <p class="m-0 truncate font-mono text-[11px] text-muted-foreground">{item.stable_key}</p>
          </div>
          <FormField label={m.dashboard_plan_access()} id={`license-entitlement-${item.id}`}>
            <Select type="single" value={entitlementState(item.id)} items={entitlementStateOptions} onValueChange={(value) => setEntitlementState(item.id, value ?? 'unconfigured')}>
              <SelectTrigger id={`license-entitlement-${item.id}`} class="w-full"><span>{entitlementStateOptions.find((option) => option.value === entitlementState(item.id))?.label}</span></SelectTrigger>
              <SelectContent>
                {#each entitlementStateOptions as option (option.value)}<SelectItem value={option.value} label={option.label}>{option.label}</SelectItem>{/each}
              </SelectContent>
            </Select>
          </FormField>
          {#if item.entitlement_type === 'tier' && entitlementState(item.id) === 'granted'}
            <FormField label={m.dashboard_tier_value()} id={`license-entitlement-value-${item.id}`}>
              <Input id={`license-entitlement-value-${item.id}`} required value={entitlementValue(item.id)} oninput={(event) => updateEntitlementValue(item.id, event.currentTarget.value)} />
            </FormField>
          {/if}
        </div>
      {/each}
    </section>
    <section class="grid gap-3 border-t border-border pt-4">
      <h3 class="m-0 text-sm font-semibold">{m.dashboard_plan_limits()}</h3>
      {#each limits as item (item.id)}
        {@const configuredLimit = form.state.values.limits.find((limit) => limit.limit_definition_id === item.id)}
        <div class="grid gap-2 rounded-md border border-border p-3">
          <div class="min-w-0">
            <p class="m-0 truncate text-sm font-medium">{item.name}</p>
            <p class="m-0 truncate font-mono text-[11px] text-muted-foreground">{item.stable_key}</p>
          </div>
          <FormField label={m.dashboard_plan_limit_state()} id={`license-limit-${item.id}`}>
            <Select type="single" value={limitState(item.id)} items={limitStateOptions} onValueChange={(value) => setLimitState(item.id, value ?? 'unconfigured')}>
              <SelectTrigger id={`license-limit-${item.id}`} class="w-full"><span>{limitStateOptions.find((option) => option.value === limitState(item.id))?.label}</span></SelectTrigger>
              <SelectContent>
                {#each limitStateOptions as option (option.value)}<SelectItem value={option.value} label={option.label}>{option.label}</SelectItem>{/each}
              </SelectContent>
            </Select>
          </FormField>
          {#if configuredLimit && configuredLimit.max_value !== null}
            <FormField label={item.unit ? `${m.dashboard_plan_maximum()} (${item.unit})` : m.dashboard_plan_maximum()} id={`license-limit-value-${item.id}`}>
              <Input id={`license-limit-value-${item.id}`} type="number" min="0" step="1" value={configuredLimit.max_value} oninput={(event) => updateLimitValue(item.id, event.currentTarget.value)} />
            </FormField>
          {/if}
        </div>
      {/each}
    </section>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="create-license-form" disabled={!customers.length || !availableKeys().length} loading={form.state.isSubmitting} loadingLabel={m.dashboard_creating_license()}>{m.dashboard_create_license()}</Button>
  </SheetFooter>
</form>
