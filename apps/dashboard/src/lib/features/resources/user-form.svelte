<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import {
    createUserSchema,
    type CreateUserFormInput,
    type CreateUserFormValues,
  } from '#lib/schemas.js';

  type Props = {
    onSubmit: (values: CreateUserFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let { onSubmit, onCancel }: Props = $props();
  let submitError = $state('');
  const defaultValues: CreateUserFormInput = {
      email: '',
      first_name: '',
      last_name: '',
      password: '',
      timezone: 'UTC',
      locale: 'en-US',
    };
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: createUserSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit(createUserSchema.parse(value));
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
</script>

<form id="create-user-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <form.Field name="email">
      {#snippet children(field)}
        <FormField label={m.dashboard_email_address()} id="user-email" error={getFieldError(field.state.meta.errors)}>
          <Input id="user-email" type="email" required autofocus autocomplete="email" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="first_name">
        {#snippet children(field)}
          <FormField label={m.dashboard_first_name()} id="user-first-name" error={getFieldError(field.state.meta.errors)}>
            <Input id="user-first-name" required autocomplete="given-name" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="last_name">
        {#snippet children(field)}
          <FormField label={m.dashboard_last_name()} id="user-last-name" error={getFieldError(field.state.meta.errors)}>
            <Input id="user-last-name" required autocomplete="family-name" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
    </div>
    <form.Field name="password">
      {#snippet children(field)}
        <FormField label={m.dashboard_password()} id="user-password" description={m.dashboard_optional()} error={getFieldError(field.state.meta.errors)}>
          <Input id="user-password" type="password" autocomplete="new-password" minlength={8} value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} placeholder={m.dashboard_password_placeholder()} />
        </FormField>
      {/snippet}
    </form.Field>
    <div class="grid gap-4 sm:grid-cols-2">
      <form.Field name="timezone">
        {#snippet children(field)}
          <FormField label={m.dashboard_timezone()} id="user-timezone">
            <Input id="user-timezone" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
      <form.Field name="locale">
        {#snippet children(field)}
          <FormField label={m.dashboard_locale()} id="user-locale">
            <Input id="user-locale" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
    </div>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="create-user-form" loading={form.state.isSubmitting} loadingLabel={m.dashboard_creating_user()}>{m.dashboard_create_user()}</Button>
  </SheetFooter>
</form>
