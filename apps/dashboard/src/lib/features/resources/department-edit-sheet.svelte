<script lang="ts">
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
  } from '@mulverse/ui/components/ui/select';
  import {
    Sheet,
    SheetContent,
    SheetFooter,
    SheetHeader,
    SheetTitle,
  } from '@mulverse/ui/components/ui/sheet';
  import type { DepartmentStatus, UpdateDepartmentRequest } from '@mulverse/sdk';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import { m } from '#lib/paraglide/messages.js';

  type Props = {
    open: boolean;
    locale: DashboardLocale;
    initialValues: {
      name: string;
      description: string;
      status: DepartmentStatus;
    };
    onSubmit: (values: UpdateDepartmentRequest) => Promise<void>;
    onClose: () => void;
  };

  let { open = $bindable(false), locale: _locale, initialValues, onSubmit, onClose }: Props = $props();

  let name = $state('');
  let description = $state('');
  let status = $state<DepartmentStatus>('active');
  let pending = $state(false);
  let formError = $state('');

  $effect(() => {
    if (open) {
      name = initialValues.name;
      description = initialValues.description;
      status = initialValues.status;
      formError = '';
    }
  });

  const statusItems = $derived([
    { value: 'active', label: m.dashboard_active() },
    { value: 'disabled', label: m.dashboard_disabled() },
  ]);
  const selectedStatusLabel = $derived(
    statusItems.find((item) => item.value === status)?.label ?? status,
  );

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    formError = '';
    pending = true;
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim() || null,
        status,
      });
      onClose();
    } catch (reason) {
      formError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
    } finally {
      pending = false;
    }
  }
</script>

<Sheet bind:open onOpenChange={(next) => !next && onClose()}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.dashboard_edit_department()}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_cancel()} onclick={onClose}>
        <X size={15} />
      </Button>
    </SheetHeader>

    <form class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
      <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
        <div class="flex flex-col gap-1.5">
          <Label for="dept-name">{m.dashboard_column_name()}</Label>
          <Input id="dept-name" bind:value={name} required />
        </div>
        <div class="flex flex-col gap-1.5">
          <Label for="dept-desc">{m.dashboard_column_description()}</Label>
          <Input id="dept-desc" bind:value={description} />
        </div>
        <div class="flex flex-col gap-1.5">
          <Label>{m.dashboard_column_status()}</Label>
          <Select type="single" bind:value={status} items={statusItems}>
            <SelectTrigger class="w-full">{selectedStatusLabel}</SelectTrigger>
            <SelectContent>
              {#each statusItems as item (item.value)}
                <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
              {/each}
            </SelectContent>
          </Select>
        </div>
        {#if formError}
          <p class="m-0 text-xs text-destructive" role="alert">{formError}</p>
        {/if}
      </div>
      <SheetFooter class="shrink-0 flex-row justify-end gap-2 border-t border-border px-4 py-3">
        <Button type="button" variant="outline" size="sm" onclick={onClose}>
          {m.dashboard_cancel()}
        </Button>
        <Button type="submit" size="sm" loading={pending}>
          {m.dashboard_save_changes()}
        </Button>
      </SheetFooter>
    </form>
  </SheetContent>
</Sheet>
