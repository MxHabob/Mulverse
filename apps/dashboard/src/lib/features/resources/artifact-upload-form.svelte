<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { Textarea } from '@mulverse/ui/components/ui/textarea';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import {
    artifactUploadSchema,
    type ArtifactUploadFormInput,
    type ArtifactUploadFormValues,
  } from '#lib/schemas.js';

  type Props = {
    loading: boolean;
    onSubmit: (file: File, values: ArtifactUploadFormValues) => Promise<void>;
  };

  let { loading, onSubmit }: Props = $props();
  let file = $state<File | null>(null);
  let submitError = $state('');
  const defaultValues: ArtifactUploadFormInput = {
    platform: 'windows',
    architecture: 'x86_64',
    signature: '',
  };
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: artifactUploadSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        if (!file) throw new Error(m.dashboard_release_file_required());
        if (file.size === 0) throw new Error(m.dashboard_release_file_empty());
        if (file.size > 2 * 1024 * 1024 * 1024) throw new Error(m.dashboard_release_file_too_large());
        await onSubmit(file, artifactUploadSchema.parse(value));
        file = null;
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : m.dashboard_release_upload_failed();
      }
    },
  }));

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    event.stopPropagation();
    void form.handleSubmit();
  }
</script>

<form class="flex flex-col gap-0 border-t border-border" onsubmit={submit}>
  <div class="grid gap-4 p-4">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <FormField label={m.dashboard_release_file()} id="artifact-file">
      <Input
        id="artifact-file"
        type="file"
        required
        accept="*/*"
        aria-label={m.dashboard_release_file()}
        onchange={(event) => file = event.currentTarget.files?.[0] ?? null}
      />
      {#if file}<span class="text-[11px] text-muted-foreground">{file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB</span>{/if}
    </FormField>
    <form.Field name="platform">
      {#snippet children(field)}
        <FormField label={m.dashboard_release_platform()} id="artifact-platform" error={getFieldError(field.state.meta.errors)}>
          <Input id="artifact-platform" required value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} placeholder="windows" />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="architecture">
      {#snippet children(field)}
        <FormField label={m.dashboard_release_architecture()} id="artifact-architecture" error={getFieldError(field.state.meta.errors)}>
          <Input id="artifact-architecture" required value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} placeholder="x86_64" />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="signature">
      {#snippet children(field)}
        <FormField label={m.dashboard_release_signature()} id="artifact-signature" description={m.dashboard_optional()}>
          <Textarea id="artifact-signature" rows={3} value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="submit" loading={loading} loadingLabel={m.dashboard_uploading()}>{m.dashboard_upload_release_artifact()}</Button>
  </SheetFooter>
</form>
