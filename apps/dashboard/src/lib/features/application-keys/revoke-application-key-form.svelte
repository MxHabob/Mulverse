<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { DialogFooter } from '@mulverse/ui/components/ui/dialog';
  import { untrack } from 'svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import { revokeApplicationKeySchema } from '#lib/schemas.js';
  import FormField from '#lib/shared/components/form-field.svelte';

  type Props = {
    pending: boolean;
    onSubmit: (reason: string) => Promise<void>;
    onCancel: () => void;
  };

  let { pending, onSubmit, onCancel }: Props = $props();
  let submitError = $state('');
  const defaultValues = untrack(() => ({ reason: '' }));
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: revokeApplicationKeySchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit(value.reason);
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

<form id="revoke-key-form" class="grid gap-4" onsubmit={submit}>
  <form.Field name="reason">
    {#snippet children(field)}
      <FormField label={m.dashboard_revoke_reason()} id="revoke-reason" error={getFieldError(field.state.meta.errors)}>
        <Input id="revoke-reason" required minlength={2} value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
      </FormField>
    {/snippet}
  </form.Field>
  {#if submitError}<p class="m-0 text-xs text-destructive" role="alert">{submitError}</p>{/if}
  <DialogFooter class="gap-2">
    <Button type="button" variant="outline" disabled={pending} onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="revoke-key-form" variant="destructive" loading={pending || form.state.isSubmitting} loadingLabel={m.dashboard_updating_key()}>{m.dashboard_confirm_revoke()}</Button>
  </DialogFooter>
</form>
