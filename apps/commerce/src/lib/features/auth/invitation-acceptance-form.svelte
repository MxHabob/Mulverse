<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { KeyRound, Lock, Mail } from '@lucide/svelte';
  import { z } from 'zod';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { untrack } from 'svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';

  export type AcceptInvitationValues = {
    token: string;
    email: string;
    first_name?: string;
    last_name?: string;
    password?: string;
  };

  type Props = {
    token: string;
    email: string;
    onSubmit: (values: AcceptInvitationValues) => Promise<void>;
  };

  let { token, email, onSubmit }: Props = $props();
  let submitError = $state('');
  const defaultValues = untrack(() => ({
    token,
    email,
    first_name: '',
    last_name: '',
    password: '',
  }));

  const schema = z.object({
    token: z.string().trim().min(1, m.dashboard_invalid_invitation()),
    email: z.string().trim().email(m.dashboard_invalid_invitation()),
    first_name: z.string().trim(),
    last_name: z.string().trim(),
    password: z.string(),
  }).superRefine((values, context) => {
    const trimmedPassword = values.password.trim();
    if (trimmedPassword.length > 0 && trimmedPassword.length < 8) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['password'],
        message: 'Password must be at least 8 characters',
      });
    }
  });

  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit({
          token: value.token.trim(),
          email: value.email.trim(),
          first_name: value.first_name.trim() || undefined,
          last_name: value.last_name.trim() || undefined,
          password: value.password.trim() || undefined,
        });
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

<form class="flex flex-col gap-4" onsubmit={submit}>
  {#if submitError}
    <div class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive" role="alert">
      {submitError}
    </div>
  {/if}

  <form.Field name="token">
    {#snippet children(field)}
      <FormField label={m.dashboard_invitation_token()} id="invite-token" error={getFieldError(field.state.meta.errors)}>
        <div class="relative flex items-center">
          <KeyRound class="pointer-events-none absolute start-3 z-[1] text-muted-foreground" size={14} />
          <Input
            class="h-9 ps-9 font-mono text-xs"
            id="invite-token"
            required
            value={field.state.value}
            oninput={(event) => field.handleChange(event.currentTarget.value)}
            onblur={field.handleBlur}
            placeholder={m.dashboard_invitation_token()}
          />
        </div>
      </FormField>
    {/snippet}
  </form.Field>

  <form.Field name="email">
    {#snippet children(field)}
      <FormField label={m.dashboard_email_address()} id="invite-email" error={getFieldError(field.state.meta.errors)}>
        <div class="relative flex items-center">
          <Mail class="pointer-events-none absolute start-3 z-[1] text-muted-foreground" size={14} />
          <Input
            id="invite-email"
            type="email"
            required
            autocomplete="email"
            class="h-9 ps-9"
            value={field.state.value}
            oninput={(event) => field.handleChange(event.currentTarget.value)}
            onblur={field.handleBlur}
            placeholder="you@company.com"
          />
        </div>
      </FormField>
    {/snippet}
  </form.Field>

  <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
    <form.Field name="first_name">
      {#snippet children(field)}
        <FormField label={m.dashboard_first_name()} id="invite-first-name" error={getFieldError(field.state.meta.errors)}>
          <Input
            id="invite-first-name"
            autocomplete="given-name"
            class="h-9"
            value={field.state.value}
            oninput={(event) => field.handleChange(event.currentTarget.value)}
            onblur={field.handleBlur}
          />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="last_name">
      {#snippet children(field)}
        <FormField label={m.dashboard_last_name()} id="invite-last-name" error={getFieldError(field.state.meta.errors)}>
          <Input
            id="invite-last-name"
            autocomplete="family-name"
            class="h-9"
            value={field.state.value}
            oninput={(event) => field.handleChange(event.currentTarget.value)}
            onblur={field.handleBlur}
          />
        </FormField>
      {/snippet}
    </form.Field>
  </div>

  <form.Field name="password">
    {#snippet children(field)}
      <FormField label={m.dashboard_password()} id="invite-password" error={getFieldError(field.state.meta.errors)}>
        <div class="relative flex items-center">
          <Lock class="pointer-events-none absolute start-3 z-[1] text-muted-foreground" size={14} />
          <Input
            id="invite-password"
            type="password"
            autocomplete="new-password"
            class="h-9 ps-9"
            value={field.state.value}
            oninput={(event) => field.handleChange(event.currentTarget.value)}
            onblur={field.handleBlur}
            placeholder={m.dashboard_password_placeholder()}
          />
        </div>
      </FormField>
    {/snippet}
  </form.Field>

  <Button
    class="mt-1 h-9 w-full"
    type="submit"
    loading={form.state.isSubmitting}
    loadingLabel={m.dashboard_validating_invitation()}
  >
    {m.dashboard_activate_account()}
  </Button>
</form>
