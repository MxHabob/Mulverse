<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { Textarea } from '@mulverse/ui/components/ui/textarea';
  import type { EntitlementDefinition, LimitDefinition } from '@mulverse/sdk';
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
    mode?: 'create' | 'edit';
    editions: Option[];
    entitlements: EntitlementDefinition[];
    limits: LimitDefinition[];
    initialValues?: CreatePlanFormInput;
    onSubmit: (values: CreatePlanFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let {
    mode = 'create',
    editions,
    entitlements,
    limits,
    initialValues,
    onSubmit,
    onCancel,
  }: Props = $props();
  let submitError = $state('');
  const defaultValues = $derived(initialValues ?? {
    edition_id: '',
    name: '',
    stable_key: '',
    description: '',
    display_order: 0,
    entitlements: [],
    limits: [],
  });
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: createPlanSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        const parsed = createPlanSchema.parse(value);
        const missingTier = entitlements.find((definition) =>
          definition.entitlement_type === 'tier'
          && parsed.entitlements.some((grant) =>
            grant.entitlement_definition_id === definition.id
            && grant.granted
            && !grant.value?.trim(),
          ),
        );
        if (missingTier) throw new Error(m.dashboard_tier_value_required());
        await onSubmit(parsed);
        onCancel();
      } catch (reason) {
        submitError = reason instanceof Error
          ? reason.message
          : mode === 'edit' ? 'Could not update plan.' : 'Could not create plan.';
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
    const stableKey = value.trim().replace(/[^A-Za-z0-9_.-]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();
    form.setFieldValue('stable_key', stableKey);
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
    if (state === 'unlimited') {
      next.push({ limit_definition_id: id, max_value: null });
    } else if (state === 'limited') {
      next.push({
        limit_definition_id: id,
        max_value: existing?.max_value ?? 0,
      });
    }
    form.setFieldValue('limits', next);
  }

  function updateLimitValue(id: string, value: string): void {
    const nextValue = Number(value);
    const next = form.state.values.limits.map((item) =>
      item.limit_definition_id === id
        ? { ...item, max_value: Number.isFinite(nextValue) ? nextValue : 0 }
        : item,
    );
    form.setFieldValue('limits', next);
  }

  function entitlementStateOptions(): Option[] {
    return [
      { value: 'unconfigured', label: m.dashboard_plan_not_configured() },
      { value: 'granted', label: m.dashboard_plan_granted() },
      { value: 'denied', label: m.dashboard_plan_denied() },
    ];
  }

  function limitStateOptions(): Option[] {
    return [
      { value: 'unconfigured', label: m.dashboard_plan_not_configured() },
      { value: 'unlimited', label: m.dashboard_plan_unlimited() },
      { value: 'limited', label: m.dashboard_plan_limited() },
    ];
  }
</script>

<form id="plan-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}
      <p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>
    {/if}

    {#if mode === 'create'}
      {#if editions.length === 0}
        <p class="m-0 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">{m.dashboard_no_editions()}</p>
      {/if}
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
    {:else}
      <div class="grid gap-1">
        <span class="text-xs font-medium text-foreground">{m.dashboard_column_edition()}</span>
        <span class="text-sm text-muted-foreground">{editions.find((item) => item.value === defaultValues.edition_id)?.label ?? defaultValues.edition_id}</span>
      </div>
    {/if}

    <form.Field name="name">
      {#snippet children(field)}
        <FormField label={m.dashboard_name()} id="plan-name" error={getFieldError(field.state.meta.errors)}>
          <Input id="plan-name" required minlength={2} autofocus value={field.state.value} oninput={(event) => updateName(event.currentTarget.value, field.handleChange)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    {#if mode === 'create'}
      <form.Field name="stable_key">
        {#snippet children(field)}
          <FormField label={m.dashboard_stable_key()} id="plan-key" error={getFieldError(field.state.meta.errors)}>
            <Input id="plan-key" required minlength={2} value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
    {:else}
      <div class="grid gap-1">
        <span class="text-xs font-medium text-foreground">{m.dashboard_stable_key()}</span>
        <span class="font-mono text-sm text-muted-foreground">{defaultValues.stable_key}</span>
      </div>
    {/if}
    <form.Field name="description">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_description()} id="plan-description" description={m.dashboard_optional()}>
          <Textarea id="plan-description" rows={3} class="min-h-[72px] resize-y" value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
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

    <section class="grid gap-3 border-t border-border pt-4">
      <div class="grid gap-1">
        <h3 class="m-0 text-sm font-semibold">{m.dashboard_plan_entitlements()}</h3>
        <p class="m-0 text-xs text-muted-foreground">{m.dashboard_plan_entitlements_help()}</p>
      </div>
      {#if entitlements.length === 0}
        <p class="m-0 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">{m.dashboard_plan_no_entitlement_definitions()}</p>
      {:else}
        <div class="grid gap-2">
          {#each entitlements as item (item.id)}
            <div class="grid gap-2 rounded-md border border-border p-3">
              <div class="min-w-0">
                <p class="m-0 truncate text-sm font-medium">{item.name}</p>
                <p class="m-0 truncate font-mono text-[11px] text-muted-foreground">{item.stable_key}</p>
                {#if item.description}<p class="mt-1 mb-0 text-xs text-muted-foreground">{item.description}</p>{/if}
              </div>
              <FormField label={m.dashboard_plan_access()} id={`plan-entitlement-${item.id}`}>
                <Select type="single" value={entitlementState(item.id)} items={entitlementStateOptions()} onValueChange={(value) => setEntitlementState(item.id, value ?? 'unconfigured')}>
                  <SelectTrigger id={`plan-entitlement-${item.id}`} class="w-full"><span>{entitlementStateOptions().find((option) => option.value === entitlementState(item.id))?.label}</span></SelectTrigger>
                  <SelectContent>
                    {#each entitlementStateOptions() as option (option.value)}<SelectItem value={option.value} label={option.label}>{option.label}</SelectItem>{/each}
                  </SelectContent>
                </Select>
              </FormField>
              {#if item.entitlement_type === 'tier' && entitlementState(item.id) === 'granted'}
                <FormField label={m.dashboard_tier_value()} id={`plan-entitlement-value-${item.id}`}>
                  <Input
                    id={`plan-entitlement-value-${item.id}`}
                    required
                    value={entitlementValue(item.id)}
                    oninput={(event) => updateEntitlementValue(item.id, event.currentTarget.value)}
                  />
                </FormField>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
    </section>

    <section class="grid gap-3 border-t border-border pt-4">
      <div class="grid gap-1">
        <h3 class="m-0 text-sm font-semibold">{m.dashboard_plan_limits()}</h3>
        <p class="m-0 text-xs text-muted-foreground">{m.dashboard_plan_limits_help()}</p>
      </div>
      {#if limits.length === 0}
        <p class="m-0 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">{m.dashboard_plan_no_limit_definitions()}</p>
      {:else}
        <div class="grid gap-2">
          {#each limits as item (item.id)}
            {@const configuredLimit = form.state.values.limits.find((limit) => limit.limit_definition_id === item.id)}
            <div class="grid gap-2 rounded-md border border-border p-3">
              <div class="min-w-0">
                <p class="m-0 truncate text-sm font-medium">{item.name}</p>
                <p class="m-0 truncate font-mono text-[11px] text-muted-foreground">{item.stable_key}</p>
                {#if item.description}<p class="mt-1 mb-0 text-xs text-muted-foreground">{item.description}</p>{/if}
              </div>
              <FormField label={m.dashboard_plan_limit_state()} id={`plan-limit-${item.id}`}>
                <Select type="single" value={limitState(item.id)} items={limitStateOptions()} onValueChange={(value) => setLimitState(item.id, value ?? 'unconfigured')}>
                  <SelectTrigger id={`plan-limit-${item.id}`} class="w-full"><span>{limitStateOptions().find((option) => option.value === limitState(item.id))?.label}</span></SelectTrigger>
                  <SelectContent>
                    {#each limitStateOptions() as option (option.value)}<SelectItem value={option.value} label={option.label}>{option.label}</SelectItem>{/each}
                  </SelectContent>
                </Select>
              </FormField>
              {#if configuredLimit && configuredLimit.max_value !== null}
                <FormField label={item.unit ? `${m.dashboard_plan_maximum()} (${item.unit})` : m.dashboard_plan_maximum()} id={`plan-limit-value-${item.id}`}>
                  <Input id={`plan-limit-value-${item.id}`} type="number" min="0" step="1" value={configuredLimit.max_value} oninput={(event) => updateLimitValue(item.id, event.currentTarget.value)} />
                </FormField>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
    </section>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="plan-form" loading={form.state.isSubmitting} loadingLabel={m.dashboard_plan_saving()}>{mode === 'edit' ? m.dashboard_plan_save() : m.dashboard_plan_create()}</Button>
  </SheetFooter>
</form>
