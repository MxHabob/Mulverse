<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { KeyRound } from '@lucide/svelte';
  import { z } from 'zod';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { untrack } from 'svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';

  type Values = { token: string; email: string };
  type Props = {
    token: string;
    email: string;
    onSubmit: (values: Values) => Promise<void>;
  };

  let { token, email, onSubmit }: Props = $props();
  let submitError = $state('');
  const defaultValues = untrack(() => ({ token, email }));
  const form = createForm(() => ({
    defaultValues,
    validators: {
      onSubmit: z.object({
        token: z.string().trim().min(1, m.dashboard_invalid_invitation()),
        email: z.string().trim().email(m.dashboard_invalid_invitation()),
      }),
    },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit({ token: value.token.trim(), email: value.email.trim() });
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : m.dashboard_invitation_error();
      }
    },
  }));

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    event.stopPropagation();
    void form.handleSubmit();
  }
</script>

<form class="grid gap-3" onsubmit={submit}>
  {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-2.5 py-[9px] text-[11px] leading-[1.45] text-destructive" role="alert">{submitError}</p>{/if}
  <form.Field name="token">
    {#snippet children(field)}
      <FormField label={m.dashboard_invitation_token()} id="invite-token" error={getFieldError(field.state.meta.errors)}>
        <div class="relative flex items-center">
          <KeyRound class="absolute start-[10px] z-[1] text-muted-foreground" size={15} />
          <Input class="ps-[33px]" id="invite-token" required value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} placeholder={m.dashboard_invitation_token()} />
        </div>
      </FormField>
    {/snippet}
  </form.Field>
  <form.Field name="email">
    {#snippet children(field)}
      <FormField label={m.dashboard_email_address()} id="invite-email" error={getFieldError(field.state.meta.errors)}>
        <Input id="invite-email" type="email" required autocomplete="email" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} placeholder={m.dashboard_email_address()} />
      </FormField>
    {/snippet}
  </form.Field>
  <Button class="mt-[7px] w-full" type="submit" loading={form.state.isSubmitting} loadingLabel={m.dashboard_validating_invitation()}>{m.dashboard_activate_account()}</Button>
</form>
