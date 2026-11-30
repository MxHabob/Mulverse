<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { untrack } from 'svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import { z } from 'zod';

  const schema = z.object({ status: z.enum(['active', 'revoked'] as const) });
  type Props = {
    status: string;
    onSubmit: (status: 'active' | 'revoked') => Promise<void>;
  };

  let { status, onSubmit }: Props = $props();
  let submitError = $state('');
  const defaultValues = untrack(() => ({
    status: status === 'revoked' ? 'revoked' as const : 'active' as const,
  }));
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        const parsed = schema.parse(value);
        await onSubmit(parsed.status);
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
      }
    },
  }));
</script>

<form class="grid gap-3" onsubmit={(event) => {
  event.preventDefault();
  event.stopPropagation();
  void form.handleSubmit();
}}>
  <form.Field name="status">
    {#snippet children(field)}
      <FormField label={m.dashboard_trial_status()} id="trial-status" error={getFieldError(field.state.meta.errors)}>
        <Select type="single" value={field.state.value} items={[
          { value: 'active', label: m.dashboard_active() },
          { value: 'revoked', label: m.dashboard_revoked() },
        ]} onValueChange={(value) => {
          if (value === 'active' || value === 'revoked') field.handleChange(value);
        }}>
          <SelectTrigger id="trial-status" class="w-full"><span>{field.state.value === 'active' ? m.dashboard_active() : m.dashboard_revoked()}</span></SelectTrigger>
          <SelectContent>
            <SelectItem value="active" label={m.dashboard_active()}>{m.dashboard_active()}</SelectItem>
            <SelectItem value="revoked" label={m.dashboard_revoked()}>{m.dashboard_revoked()}</SelectItem>
          </SelectContent>
        </Select>
      </FormField>
    {/snippet}
  </form.Field>
  {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
  <div class="flex justify-end"><Button type="submit" variant="outline" loading={form.state.isSubmitting} loadingLabel={m.dashboard_updating_status()}>{m.dashboard_update_status()}</Button></div>
</form>
