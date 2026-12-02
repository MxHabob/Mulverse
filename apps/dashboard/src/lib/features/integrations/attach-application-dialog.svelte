<script lang="ts">
  import { Button } from '@mulverse/ui/components/ui/button';
  import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
  } from '@mulverse/ui/components/ui/dialog';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
  } from '@mulverse/ui/components/ui/select';
  import { m } from '#lib/paraglide/messages.js';

  type Option = { value: string; label: string };
  type Props = {
    open?: boolean;
    applications: Option[];
    pending?: boolean;
    onAttach: (applicationId: string, environment?: string) => Promise<void>;
  };

  let {
    open = $bindable(false),
    applications,
    pending = false,
    onAttach,
  }: Props = $props();

  let applicationId = $state('');
  let environment = $state('production');
  let error = $state('');

  $effect(() => {
    if (open) {
      error = '';
      if (!applicationId && applications.length > 0) {
        applicationId = applications[0]!.value;
      }
    }
  });

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!applicationId || pending) return;
    error = '';
    try {
      await onAttach(applicationId, environment.trim() || undefined);
      open = false;
      applicationId = '';
      environment = 'production';
    } catch (cause) {
      error = cause instanceof Error ? cause.message : m.dashboard_action_failed();
    }
  }
</script>

<Dialog bind:open>
  <DialogContent class="max-w-[400px]">
    <DialogHeader>
      <DialogTitle>{m.dashboard_attach_application()}</DialogTitle>
    </DialogHeader>
    <form class="space-y-4" onsubmit={submit}>
      <div class="space-y-1.5">
        <Label>{m.dashboard_application()}</Label>
        <Select type="single" bind:value={applicationId} items={applications}>
          <SelectTrigger class="w-full">
            {applications.find((item) => item.value === applicationId)?.label ?? m.dashboard_select_application()}
          </SelectTrigger>
          <SelectContent>
            {#each applications as item (item.value)}
              <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
            {/each}
          </SelectContent>
        </Select>
      </div>
      <div class="space-y-1.5">
        <Label for="attach-env">{m.dashboard_environment()}</Label>
        <Input id="attach-env" bind:value={environment} placeholder="production" />
      </div>
      {#if error}
        <p class="m-0 text-xs text-destructive" role="alert">{error}</p>
      {/if}
      <DialogFooter>
        <Button type="button" variant="outline" size="sm" disabled={pending} onclick={() => (open = false)}>
          {m.dashboard_cancel()}
        </Button>
        <Button type="submit" size="sm" loading={pending}>
          {m.dashboard_attach_application()}
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
