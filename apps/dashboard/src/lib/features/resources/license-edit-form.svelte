<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import type { LicenseDetails } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { untrack } from 'svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import { updateLicenseSchema, type UpdateLicenseFormInput, type UpdateLicenseFormValues } from '#lib/schemas.js';

  type Props = {
    details: LicenseDetails;
    onSubmit: (values: UpdateLicenseFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let { details, onSubmit, onCancel }: Props = $props();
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
        await onSubmit({
          ...parsed,
          valid_from: new Date(parsed.valid_from).toISOString(),
          valid_until: parsed.valid_until ? new Date(parsed.valid_until).toISOString() : undefined,
        });
        onCancel();
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : 'Could not update license.';
      }
    },
  }));

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    event.stopPropagation();
    void form.handleSubmit();
  }
</script>

<form id="edit-license-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="min_version">
        {#snippet children(field)}
          <FormField label="Minimum version" id="license-min-version" description={m.dashboard_optional()} error={getFieldError(field.state.meta.errors)}>
            <Input id="license-min-version" value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="max_version">
        {#snippet children(field)}
          <FormField label="Maximum version" id="license-max-version" description={m.dashboard_optional()} error={getFieldError(field.state.meta.errors)}>
            <Input id="license-max-version" value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
    </div>
    <form.Field name="offline_allowed">
      {#snippet children(field)}
        <FormField label="Offline use" id="license-offline">
          <Select type="single" value={String(field.state.value)} items={[
            { value: 'true', label: 'Allowed' },
            { value: 'false', label: 'Not allowed' },
          ]} onValueChange={(value) => field.handleChange(value === 'true')}>
            <SelectTrigger id="license-offline" class="w-full"><span>{field.state.value ? 'Allowed' : 'Not allowed'}</span></SelectTrigger>
            <SelectContent>
              <SelectItem value="true" label="Allowed">Allowed</SelectItem>
              <SelectItem value="false" label="Not allowed">Not allowed</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      {/snippet}
    </form.Field>
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="offline_grace_period_days">
        {#snippet children(field)}
          <FormField label="Offline grace period (days)" id="license-grace-days" error={getFieldError(field.state.meta.errors)}>
            <Input id="license-grace-days" type="number" min="0" max="3650" step="1" value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value ? Number(event.currentTarget.value) : undefined)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="verification_interval_hours">
        {#snippet children(field)}
          <FormField label="Verification interval (hours)" id="license-verification-hours" description={m.dashboard_optional()} error={getFieldError(field.state.meta.errors)}>
            <Input id="license-verification-hours" type="number" min="1" step="1" value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value ? Number(event.currentTarget.value) : undefined)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="valid_from">
        {#snippet children(field)}
          <FormField label="Valid from" id="license-valid-from" error={getFieldError(field.state.meta.errors)}>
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
    <Button type="submit" form="edit-license-form" loading={form.state.isSubmitting} loadingLabel="Saving changes">Save changes</Button>
  </SheetFooter>
</form>
