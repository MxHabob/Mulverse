<script lang="ts">
  import { Button } from '@mulverse/ui/components/ui/button';
  import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
  } from '@mulverse/ui/components/ui/dialog';
  import { m } from '#lib/paraglide/messages.js';

  type Props = {
    open?: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    pending: boolean;
    error: string;
    onConfirm: () => void;
    onClose: () => void;
  };

  let {
    open = $bindable(false),
    title,
    description,
    confirmLabel,
    pending,
    error,
    onConfirm,
    onClose,
  }: Props = $props();
</script>

<Dialog bind:open>
  <DialogContent class="max-w-[420px] gap-0 p-5">
    <DialogHeader class="mb-4">
      <DialogTitle class="text-base">{title}</DialogTitle>
      <DialogDescription class="text-sm">{description}</DialogDescription>
    </DialogHeader>
    {#if error}<p class="mb-4 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{error}</p>{/if}
    <DialogFooter class="flex-row justify-end gap-2">
      <Button type="button" variant="outline" disabled={pending} onclick={onClose}>{m.dashboard_cancel()}</Button>
      <Button type="button" variant="destructive" loading={pending} loadingLabel={m.dashboard_working()} onclick={onConfirm}>{confirmLabel}</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
