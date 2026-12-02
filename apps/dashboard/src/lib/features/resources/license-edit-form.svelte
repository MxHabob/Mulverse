<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import type {
    Activation,
    ApplicationEdition,
    ApplicationPlan,
    LicenseDetails,
  } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { untrack } from 'svelte';
  import type { EntitlementDefinition, LimitDefinition } from '@mulverse/sdk';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import LicenseLifecycleActions from '#lib/features/resources/license-lifecycle-actions.svelte';
  import { updateLicenseSchema, type UpdateLicenseFormInput, type UpdateLicenseFormValues } from '#lib/schemas.js';

  type Props = {
    details: LicenseDetails;
    editions: ApplicationEdition[];
    plans: ApplicationPlan[];
    activations: Activation[];
    activationsLoading: boolean;
    activationsError: string;
    entitlements: EntitlementDefinition[];
    limits: LimitDefinition[];
    onSubmit: (values: UpdateLicenseFormValues) => Promise<void>;
    onSuspend: () => Promise<void>;
    onReactivate?: () => Promise<void>;
    onRevoke: (reason: string) => Promise<void>;
    onRenew: (validUntil: string) => Promise<void>;
    onDeactivateActivation?: (activationId: string) => Promise<void>;
    onCancel: () => void;
  };

  let {
    details,
    editions,
    plans,
    activations,
    activationsLoading,
    activationsError,
    entitlements,
    limits,
    onSubmit,
    onSuspend,
    onReactivate,
    onRevoke,
    onRenew,
    onDeactivateActivation,
    onCancel,
  }: Props = $props();
  let submitError = $state('');

  function toLocalDateTime(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }

  const defaultValues: UpdateLicenseFormInput = untrack(() => ({
    edition_id: details.license.edition_id ?? '',
    entitlements: details.entitlements.map((grant) => ({
      entitlement_definition_id: grant.entitlement_definition_id,
      granted: grant.granted,
      value: grant.value ?? undefined,
    })),
    limits: details.limits.map((grant) => ({
      limit_definition_id: grant.limit_definition_id,
      max_value: grant.max_value ?? null,
    })),
    max_version: details.license.max_version ?? '',
    min_version: details.license.min_version ?? '',
    offline_allowed: details.license.offline_allowed,
    offline_grace_period_days: details.license.offline_grace_period_days ?? 14,
    plan_id: details.license.plan_id ?? '',
    valid_from: toLocalDateTime(details.license.valid_from),
    valid_until: details.license.valid_until ? toLocalDateTime(details.license.valid_until) : '',
    verification_interval_hours: details.license.verification_interval_hours ?? undefined,
  }));
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: updateLicenseSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        const parsed = updateLicenseSchema.parse(value);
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
          valid_from: new Date(parsed.valid_from).toISOString(),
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
    const plan = plans.find((item) => item.id === planId);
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

  function setEdition(editionId: string, handleChange: (value: string) => void): void {
    handleChange(editionId);
    const selectedPlan = plans.find((plan) => plan.id === form.state.values.plan_id);
    if (selectedPlan && selectedPlan.edition_id !== editionId) {
      form.setFieldValue('plan_id', '');
      form.setFieldValue('entitlements', []);
      form.setFieldValue('limits', []);
    }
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
    const limit = form.state.values.limits.find((item) => item.limit_definition_id === id);
    return !limit ? 'unconfigured' : limit.max_value === null ? 'unlimited' : 'limited';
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

<form id="edit-license-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="edition_id">
        {#snippet children(field)}
          <FormField label={m.dashboard_column_edition()} id="edit-license-edition">
            <Select type="single" value={field.state.value} items={editions.map((item) => ({ value: item.id, label: item.name }))} onValueChange={(value) => setEdition(value ?? '', field.handleChange)}>
              <SelectTrigger id="edit-license-edition" class="w-full"><span>{editions.find((item) => item.id === field.state.value)?.name ?? m.dashboard_select_edition()}</span></SelectTrigger>
              <SelectContent>
                {#each editions as item (item.id)}<SelectItem value={item.id} label={item.name}>{item.name}</SelectItem>{/each}
              </SelectContent>
            </Select>
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="plan_id">
        {#snippet children(field)}
          {@const availablePlans = plans.filter((plan) =>
            (plan.status === 'active' || plan.id === field.state.value)
            && (!form.state.values.edition_id || plan.edition_id === form.state.values.edition_id),
          )}
          <FormField label={m.dashboard_column_plan()} id="edit-license-plan">
            <Select type="single" value={field.state.value} items={availablePlans.map((item) => ({ value: item.id, label: item.name }))} onValueChange={(value) => setPlan(value ?? '', field.handleChange)}>
              <SelectTrigger id="edit-license-plan" class="w-full"><span>{plans.find((item) => item.id === field.state.value)?.name ?? m.dashboard_select_plan()}</span></SelectTrigger>
              <SelectContent>
                {#each availablePlans as item (item.id)}<SelectItem value={item.id} label={item.name}>{item.name}</SelectItem>{/each}
              </SelectContent>
            </Select>
          </FormField>
        {/snippet}
      </form.Field>
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="min_version">
        {#snippet children(field)}
          <FormField label={m.dashboard_minimum_version()} id="license-min-version" description={m.dashboard_optional()} error={getFieldError(field.state.meta.errors)}>
            <Input id="license-min-version" value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="max_version">
        {#snippet children(field)}
          <FormField label={m.dashboard_maximum_version()} id="license-max-version" description={m.dashboard_optional()} error={getFieldError(field.state.meta.errors)}>
            <Input id="license-max-version" value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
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
          <FormField label={m.dashboard_plan_access()} id={`edit-license-entitlement-${item.id}`}>
            <Select type="single" value={entitlementState(item.id)} items={entitlementStateOptions} onValueChange={(value) => setEntitlementState(item.id, value ?? 'unconfigured')}>
              <SelectTrigger id={`edit-license-entitlement-${item.id}`} class="w-full"><span>{entitlementStateOptions.find((option) => option.value === entitlementState(item.id))?.label}</span></SelectTrigger>
              <SelectContent>
                {#each entitlementStateOptions as option (option.value)}<SelectItem value={option.value} label={option.label}>{option.label}</SelectItem>{/each}
              </SelectContent>
            </Select>
          </FormField>
          {#if item.entitlement_type === 'tier' && entitlementState(item.id) === 'granted'}
            <FormField label={m.dashboard_tier_value()} id={`edit-license-entitlement-value-${item.id}`}>
              <Input id={`edit-license-entitlement-value-${item.id}`} required value={entitlementValue(item.id)} oninput={(event) => updateEntitlementValue(item.id, event.currentTarget.value)} />
            </FormField>
          {/if}
        </div>
      {/each}
    </section>
    <section class="grid gap-3 border-t border-border pt-4">
      <h3 class="m-0 text-sm font-semibold">{m.dashboard_license_activations()}</h3>
      {#if activationsError}
        <p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{activationsError}</p>
      {:else if activationsLoading}
        <div class="grid gap-2" aria-busy="true">
          <div class="h-14 animate-pulse rounded-md border border-border bg-muted"></div>
          <div class="h-14 animate-pulse rounded-md border border-border bg-muted"></div>
        </div>
      {:else if activations.length === 0}
        <p class="m-0 text-xs text-muted-foreground">{m.dashboard_license_no_activations()}</p>
      {:else}
        {#each activations as activation (activation.id)}
          <div class="grid gap-1 rounded-md border border-border p-3">
            <div class="flex items-center justify-between gap-3">
              <span class="truncate text-sm font-medium">{activation.machine_label || activation.installation_id}</span>
              <div class="flex items-center gap-2">
                <span class="text-xs text-muted-foreground">{activation.status}</span>
                {#if activation.status === 'active' && onDeactivateActivation}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    class="h-6 px-2 text-xs text-destructive hover:text-destructive"
                    onclick={() => void onDeactivateActivation(activation.id)}
                  >
                    {m.dashboard_deactivate_activation()}
                  </Button>
                {/if}
              </div>
            </div>
            <p class="m-0 text-xs text-muted-foreground">{activation.platform}{activation.app_version ? ` · ${activation.app_version}` : ''}</p>
            <p class="m-0 text-xs text-muted-foreground">{activation.last_seen_at ? new Date(activation.last_seen_at).toLocaleString() : ''}</p>
          </div>
        {/each}
      {/if}
      <LicenseLifecycleActions
        status={details.license.status}
        validUntil={details.license.valid_until}
        {onSuspend}
        {onReactivate}
        {onRevoke}
        {onRenew}
      />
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
          <FormField label={m.dashboard_plan_limit_state()} id={`edit-license-limit-${item.id}`}>
            <Select type="single" value={limitState(item.id)} items={limitStateOptions} onValueChange={(value) => setLimitState(item.id, value ?? 'unconfigured')}>
              <SelectTrigger id={`edit-license-limit-${item.id}`} class="w-full"><span>{limitStateOptions.find((option) => option.value === limitState(item.id))?.label}</span></SelectTrigger>
              <SelectContent>
                {#each limitStateOptions as option (option.value)}<SelectItem value={option.value} label={option.label}>{option.label}</SelectItem>{/each}
              </SelectContent>
            </Select>
          </FormField>
          {#if configuredLimit && configuredLimit.max_value !== null}
            <FormField label={item.unit ? `${m.dashboard_plan_maximum()} (${item.unit})` : m.dashboard_plan_maximum()} id={`edit-license-limit-value-${item.id}`}>
              <Input id={`edit-license-limit-value-${item.id}`} type="number" min="0" step="1" value={configuredLimit.max_value} oninput={(event) => updateLimitValue(item.id, event.currentTarget.value)} />
            </FormField>
          {/if}
        </div>
      {/each}
    </section>
    <form.Field name="offline_allowed">
      {#snippet children(field)}
        <FormField label={m.dashboard_offline_use()} id="license-offline">
          <Select type="single" value={String(field.state.value)} items={[
            { value: 'true', label: m.dashboard_allowed() },
            { value: 'false', label: m.dashboard_not_allowed() },
          ]} onValueChange={(value) => field.handleChange(value === 'true')}>
            <SelectTrigger id="license-offline" class="w-full"><span>{field.state.value ? m.dashboard_allowed() : m.dashboard_not_allowed()}</span></SelectTrigger>
            <SelectContent>
              <SelectItem value="true" label={m.dashboard_allowed()}>{m.dashboard_allowed()}</SelectItem>
              <SelectItem value="false" label={m.dashboard_not_allowed()}>{m.dashboard_not_allowed()}</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      {/snippet}
    </form.Field>
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="offline_grace_period_days">
        {#snippet children(field)}
          <FormField label={m.dashboard_offline_grace_period_days()} id="license-grace-days" error={getFieldError(field.state.meta.errors)}>
            <Input id="license-grace-days" type="number" min="0" max="3650" step="1" value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value ? Number(event.currentTarget.value) : undefined)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="verification_interval_hours">
        {#snippet children(field)}
          <FormField label={m.dashboard_verification_interval_hours()} id="license-verification-hours" description={m.dashboard_optional()} error={getFieldError(field.state.meta.errors)}>
            <Input id="license-verification-hours" type="number" min="1" step="1" value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value ? Number(event.currentTarget.value) : undefined)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="valid_from">
        {#snippet children(field)}
          <FormField label={m.dashboard_valid_from()} id="license-valid-from" error={getFieldError(field.state.meta.errors)}>
            <Input id="license-valid-from" type="datetime-local" required value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="valid_until">
        {#snippet children(field)}
          <FormField label={m.dashboard_column_valid_until()} id="license-valid-until" description={m.dashboard_optional()} error={getFieldError(field.state.meta.errors)}>
            <Input id="license-valid-until" type="datetime-local" value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
    </div>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="edit-license-form" loading={form.state.isSubmitting} loadingLabel={m.dashboard_saving_changes()}>{m.dashboard_save_changes()}</Button>
  </SheetFooter>
</form>
