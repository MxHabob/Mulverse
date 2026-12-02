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
    SheetClose,
    SheetContent,
    SheetDescription,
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

  let { open = $bindable(false), locale, initialValues, onSubmit, onClose }: Props = $props();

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
  <SheetContent side={locale === 'ar' ? 'left' : 'right'} class="w-full max-w-[420px] p-0">
    <SheetHeader class="flex flex-row items-start justify-between border-b border-border px-5 py-4">
      <div>
        <SheetTitle class="text-sm font-semibold">{m.dashboard_edit_department()}</SheetTitle>
        <SheetDescription class="mt-1 text-xs text-muted-foreground">
          {m.dashboard_departments_intro()}
        </SheetDescription>
      </div>
      <SheetClose class="rounded-md p-1 text-muted-foreground hover:bg-muted">
        <X size={16} />
      </SheetClose>
    </SheetHeader>

    <form class="flex flex-col gap-4 p-5" onsubmit={submit}>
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
      <div class="mt-2 flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onclick={onClose}>
          {m.dashboard_cancel()}
        </Button>
        <Button type="submit" size="sm" loading={pending}>
          {m.dashboard_save_changes()}
        </Button>
      </div>
    </form>
  </SheetContent>
</Sheet>
