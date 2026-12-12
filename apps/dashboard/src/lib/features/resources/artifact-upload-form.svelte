<script lang="ts">
import { createForm } from "@tanstack/svelte-form";
import { Button } from "@mulverse/ui/components/ui/button";
import { Input } from "@mulverse/ui/components/ui/input";
import { SheetFooter } from "@mulverse/ui/components/ui/sheet";
import { Textarea } from "@mulverse/ui/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@mulverse/ui/components/ui/select";
import { m } from "#lib/paraglide/messages.js";
import { getFieldError } from "#lib/shared/form-errors.js";
import FormField from "#lib/shared/components/form-field.svelte";
import {
  artifactUploadSchema,
  type ArtifactUploadFormInput,
  type ArtifactUploadFormValues,
} from "#lib/schemas.js";

type Props = {
  loading: boolean;
  onSubmit: (values: ArtifactUploadFormValues) => Promise<void>;
};

let { loading, onSubmit }: Props = $props();
let submitError = $state("");
const defaultValues: ArtifactUploadFormInput = {
  component: "desktop",
  format: "exe",
  platform: "windows",
  architecture: "x86_64",
  file_name: "",
  storage_path: "",
  checksum_sha256: "",
  file_size_bytes: 0,
  signature: "",
};
const form = createForm(() => ({
  defaultValues,
  validators: { onSubmit: artifactUploadSchema },
  onSubmit: async ({ value }) => {
    submitError = "";
    try {
      await onSubmit(artifactUploadSchema.parse(value));
    } catch (reason) {
      submitError =
        reason instanceof Error
          ? reason.message
          : m.dashboard_release_upload_failed();
    }
  },
}));

function submit(event: SubmitEvent): void {
  event.preventDefault();
  event.stopPropagation();
  void form.handleSubmit();
}
</script>

<form class="flex min-h-0 flex-1 flex-col gap-0 border-t border-border" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 grid-cols-2 content-start gap-2.5 p-3">
    {#if submitError}<p class="col-span-2 m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <form.Field name="component">
      {#snippet children(field)}
        <FormField label={m.dashboard_release_component()} id="artifact-component" error={getFieldError(field.state.meta.errors)}>
          <Select type="single" value={field.state.value} items={[
            { value: "desktop", label: "Desktop" },
            { value: "mobile", label: "Mobile" },
            { value: "web", label: "Web" },
            { value: "api", label: "API" },
            { value: "cli", label: "CLI" },
          ]} onValueChange={(value) => field.handleChange((value ?? "desktop") as "desktop" | "mobile" | "web" | "api" | "cli")}>
            <SelectTrigger id="artifact-component" class="w-full"><span>{field.state.value}</span></SelectTrigger>
            <SelectContent>
              <SelectItem value="desktop" label="Desktop">Desktop</SelectItem>
              <SelectItem value="mobile" label="Mobile">Mobile</SelectItem>
              <SelectItem value="web" label="Web">Web</SelectItem>
              <SelectItem value="api" label="API">API</SelectItem>
              <SelectItem value="cli" label="CLI">CLI</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="format">
      {#snippet children(field)}
        <FormField label={m.dashboard_release_format()} id="artifact-format" error={getFieldError(field.state.meta.errors)}>
          <Input id="artifact-format" required value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} placeholder="exe" />
        </FormField>
      {/snippet}
    </form.Field>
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
    <form.Field name="file_name">
      {#snippet children(field)}
        <FormField label={m.dashboard_release_file_name()} id="artifact-file-name" error={getFieldError(field.state.meta.errors)}>
          <Input id="artifact-file-name" required value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} placeholder="Orbis-1.2.31-windows-x86_64-setup.exe" />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="file_size_bytes">
      {#snippet children(field)}
        <FormField label={m.dashboard_release_file_size()} id="artifact-size" error={getFieldError(field.state.meta.errors)}>
          <Input id="artifact-size" type="number" min="1" value={String(field.state.value ?? "")} oninput={(event) => field.handleChange(Number(event.currentTarget.value))} onblur={field.handleBlur} placeholder="16777216" />
        </FormField>
      {/snippet}
    </form.Field>
    <div class="col-span-2">
      <form.Field name="storage_path">
        {#snippet children(field)}
          <FormField label={m.dashboard_release_storage_path()} id="artifact-storage-path" error={getFieldError(field.state.meta.errors)}>
            <Input id="artifact-storage-path" required value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} placeholder="https://updates.mulverse.com/orbis/releases/v1.2.31/file.exe" />
          </FormField>
        {/snippet}
      </form.Field>
    </div>
    <div class="col-span-2">
      <form.Field name="checksum_sha256">
        {#snippet children(field)}
          <FormField label={m.dashboard_release_checksum()} id="artifact-checksum" error={getFieldError(field.state.meta.errors)}>
            <Input id="artifact-checksum" required value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} placeholder="64 hexadecimal characters" />
          </FormField>
        {/snippet}
      </form.Field>
    </div>
    <div class="col-span-2">
      <form.Field name="signature">
        {#snippet children(field)}
          <FormField label={m.dashboard_release_signature()} id="artifact-signature" description={m.dashboard_optional()}>
            <Textarea id="artifact-signature" rows={2} value={field.state.value ?? ''} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
    </div>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-2.5">
    <Button type="submit" loading={loading} loadingLabel={m.dashboard_uploading()}>{m.dashboard_upload_release_artifact()}</Button>
  </SheetFooter>
</form>
