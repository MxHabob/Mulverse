<script lang="ts">
import { createForm } from "@tanstack/svelte-form";
import { Button } from "@mulverse/ui/components/ui/button";
import { Input } from "@mulverse/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@mulverse/ui/components/ui/select";
import { SheetFooter } from "@mulverse/ui/components/ui/sheet";
import { Textarea } from "@mulverse/ui/components/ui/textarea";
import { m } from "#lib/paraglide/messages.js";
import { getFieldError } from "#lib/shared/form-errors.js";
import FormField from "#lib/shared/components/form-field.svelte";
import {
  createReleaseSchema,
  type CreateReleaseFormInput,
  type CreateReleaseFormValues,
} from "#lib/schemas.js";

type Option = { value: string; label: string };
type Props = {
  channels: Option[];
  onCreateChannel: () => void;
  onSubmit: (values: CreateReleaseFormValues) => Promise<void>;
  onCancel: () => void;
};

let { channels, onCreateChannel, onSubmit, onCancel }: Props = $props();
let submitError = $state("");
const defaultValues: CreateReleaseFormInput = {
  channel_id: "",
  version: "",
  release_notes: "",
  min_upgrade_version: "",
};
const form = createForm(() => ({
  defaultValues,
  validators: { onSubmit: createReleaseSchema },
  onSubmit: async ({ value }) => {
    submitError = "";
    try {
      await onSubmit(createReleaseSchema.parse(value));
      onCancel();
    } catch (reason) {
      submitError =
        reason instanceof Error ? reason.message : m.dashboard_action_failed();
    }
  },
}));

function submit(event: SubmitEvent): void {
  event.preventDefault();
  event.stopPropagation();
  void form.handleSubmit();
}
</script>

<form id="create-release-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    {#if channels.length === 0}
      <div class="grid gap-3 rounded-md border border-border bg-muted/40 p-3">
        <p class="m-0 text-xs text-muted-foreground">{m.dashboard_create_release_prompt()}</p>
        <Button type="button" variant="outline" onclick={onCreateChannel}>{m.dashboard_create_channel()}</Button>
      </div>
    {/if}
    <form.Field name="channel_id">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_channel()} id="release-channel" error={getFieldError(field.state.meta.errors)}>
          <div class="flex items-center gap-2">
            <div class="min-w-0 flex-1">
              <Select type="single" value={field.state.value} items={channels} onValueChange={(value) => field.handleChange(value ?? '')}>
                <SelectTrigger id="release-channel" class="w-full"><span>{channels.find((item) => item.value === field.state.value)?.label ?? m.dashboard_select_channel()}</span></SelectTrigger>
                <SelectContent>
                  {#each channels as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
                </SelectContent>
              </Select>
            </div>
            <Button type="button" variant="outline" size="sm" class="shrink-0" onclick={onCreateChannel}>
              {m.dashboard_create_channel()}
            </Button>
          </div>
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="version">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_version()} id="release-version" error={getFieldError(field.state.meta.errors)}>
          <Input id="release-version" required autofocus placeholder="1.0.0" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="min_upgrade_version">
      {#snippet children(field)}
        <FormField label={m.dashboard_minimum_upgrade_version()} id="release-min-version" description={m.dashboard_optional()} error={getFieldError(field.state.meta.errors)}>
          <Input id="release-min-version" placeholder="1.0.0" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="release_notes">
      {#snippet children(field)}
        <FormField label={m.dashboard_release_notes()} id="release-notes" description={m.dashboard_optional()}>
          <Textarea id="release-notes" rows={5} class="min-h-[120px] resize-y" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="create-release-form" disabled={!channels.length} loading={form.state.isSubmitting} loadingLabel={m.dashboard_creating_release()}>{m.dashboard_create_release()}</Button>
  </SheetFooter>
</form>
