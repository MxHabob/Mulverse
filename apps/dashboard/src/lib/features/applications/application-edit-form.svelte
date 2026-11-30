<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { Textarea } from '@mulverse/ui/components/ui/textarea';
  import { untrack } from 'svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import { updateApplicationSchema, type UpdateApplicationFormValues } from '#lib/schemas.js';

  type Props = {
    initialValues: UpdateApplicationFormValues;
    onSubmit: (values: UpdateApplicationFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let { initialValues, onSubmit, onCancel }: Props = $props();
  let submitError = $state('');
  const defaultValues = untrack(() => ({ ...initialValues }));
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: updateApplicationSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit(updateApplicationSchema.parse(value));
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

  function applicationTypeLabel(value: string): string {
    switch (value) {
      case 'desktop_application': return m.dashboard_desktop_application();
      case 'web_application': return m.dashboard_web_application();
      case 'saa_s': return 'SaaS';
      case 'api': return 'API';
      case 'service': return m.dashboard_service();
      case 'library': return m.dashboard_library();
      default: return m.dashboard_status_unknown();
    }
  }

  function applicationStatusLabel(value: string): string {
    switch (value) {
      case 'active': return m.dashboard_active();
      case 'disabled': return m.dashboard_disabled();
      case 'archived': return m.dashboard_archived();
      default: return m.dashboard_status_unknown();
    }
  }
</script>

<form id="edit-application-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <form.Field name="name">
      {#snippet children(field)}
        <FormField label={m.dashboard_name()} id="application-name" error={getFieldError(field.state.meta.errors)}>
          <Input id="application-name" required minlength={2} autofocus value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="description">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_description()} id="application-description" description={m.dashboard_optional()}>
          <Textarea id="application-description" rows={4} class="min-h-[96px] resize-y" value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="application_type">
      {#snippet children(field)}
        <FormField label={m.dashboard_application_type()} id="application-type" error={getFieldError(field.state.meta.errors)}>
          <Select type="single" value={field.state.value} items={[
            { value: 'desktop_application', label: m.dashboard_desktop_application() },
            { value: 'web_application', label: m.dashboard_web_application() },
            { value: 'saa_s', label: 'SaaS' },
            { value: 'api', label: 'API' },
            { value: 'service', label: m.dashboard_service() },
            { value: 'library', label: m.dashboard_library() },
          ]} onValueChange={(value) => {
            if (value === 'desktop_application' || value === 'web_application' || value === 'saa_s' || value === 'api' || value === 'service' || value === 'library') field.handleChange(value);
          }}>
            <SelectTrigger id="application-type" class="w-full"><span>{applicationTypeLabel(field.state.value)}</span></SelectTrigger>
            <SelectContent>
              <SelectItem value="desktop_application" label={m.dashboard_desktop_application()}>{m.dashboard_desktop_application()}</SelectItem>
              <SelectItem value="web_application" label={m.dashboard_web_application()}>{m.dashboard_web_application()}</SelectItem>
              <SelectItem value="saa_s" label="SaaS">SaaS</SelectItem>
              <SelectItem value="api" label="API">API</SelectItem>
              <SelectItem value="service" label={m.dashboard_service()}>{m.dashboard_service()}</SelectItem>
              <SelectItem value="library" label={m.dashboard_library()}>{m.dashboard_library()}</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="status">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_status()} id="application-status" error={getFieldError(field.state.meta.errors)}>
          <Select type="single" value={field.state.value} items={[
            { value: 'active', label: m.dashboard_active() },
            { value: 'disabled', label: m.dashboard_disabled() },
            { value: 'archived', label: m.dashboard_archived() },
          ]} onValueChange={(value) => {
            if (value === 'active' || value === 'disabled' || value === 'archived') field.handleChange(value);
          }}>
            <SelectTrigger id="application-status" class="w-full"><span>{applicationStatusLabel(field.state.value)}</span></SelectTrigger>
            <SelectContent>
              <SelectItem value="active" label={m.dashboard_active()}>{m.dashboard_active()}</SelectItem>
              <SelectItem value="disabled" label={m.dashboard_disabled()}>{m.dashboard_disabled()}</SelectItem>
              <SelectItem value="archived" label={m.dashboard_archived()}>{m.dashboard_archived()}</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      {/snippet}
    </form.Field>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="edit-application-form" loading={form.state.isSubmitting} loadingLabel={m.dashboard_saving_changes()}>{m.dashboard_save_changes()}</Button>
  </SheetFooter>
</form>
