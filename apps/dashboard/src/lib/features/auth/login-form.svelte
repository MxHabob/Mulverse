<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { ArrowRight, KeyRound, Mail } from '@lucide/svelte';
  import { z } from 'zod';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';

  type LoginValues = { email: string; password: string };
  type Props = { onSubmit: (values: LoginValues) => Promise<void> };

  let { onSubmit }: Props = $props();
  let submitError = $state('');
  const form = createForm(() => ({
    defaultValues: { email: '', password: '' },
    validators: {
      onSubmit: z.object({
        email: z.string().trim().email(m.dashboard_invalid_sign_in()),
        password: z.string(),
      }),
    },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit({ email: value.email.trim(), password: value.password });
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : m.dashboard_auth_connection_error();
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
  <form.Field name="email">
    {#snippet children(field)}
      <FormField label={m.dashboard_email_address()} id="email" error={getFieldError(field.state.meta.errors)}>
        <div class="relative flex items-center">
          <Mail class="absolute start-[10px] z-[1] text-muted-foreground" size={15} />
          <Input class="ps-[33px]" id="email" type="email" required autocomplete="email" placeholder="you@company.com" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </div>
      </FormField>
    {/snippet}
  </form.Field>
  <form.Field name="password">
    {#snippet children(field)}
      <FormField label={m.dashboard_password()} id="password">
        <div class="relative flex items-center">
          <KeyRound class="absolute start-[10px] z-[1] text-muted-foreground" size={15} />
          <Input class="ps-[33px]" id="password" type="password" autocomplete="current-password" placeholder={m.dashboard_password_placeholder()} value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </div>
      </FormField>
    {/snippet}
  </form.Field>
  <Button class="mt-[7px] w-full" type="submit" loading={form.state.isSubmitting} loadingLabel={m.dashboard_signing_in()}>{m.dashboard_continue()} <ArrowRight size={16} class="rtl:rotate-180" /></Button>
</form>
