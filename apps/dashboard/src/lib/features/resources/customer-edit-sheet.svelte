<script lang="ts">
import { X } from "@lucide/svelte";
import { Button } from "@mulverse/ui/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@mulverse/ui/components/ui/sheet";
import CustomerEditForm from "#lib/features/resources/customer-edit-form.svelte";
import { m } from "#lib/paraglide/messages.js";
import type { UpdateCustomerFormValues } from "#lib/schemas.js";

type Props = {
  open: boolean;
  customer: {
    id: string;
    name: string;
    slug: string;
    status: string;
    custom_domain?: string | null;
  };
  onSubmit: (id: string, values: UpdateCustomerFormValues) => Promise<void>;
  onClose: () => void;
};

let { open = $bindable(), customer, onSubmit, onClose }: Props = $props();
</script>

<Sheet bind:open>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.dashboard_edit_customer()}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_cancel()} onclick={onClose}><X size={15} /></Button>
    </SheetHeader>
    {#if open}
      <CustomerEditForm {customer} {onSubmit} onCancel={onClose} />
    {/if}
  </SheetContent>
</Sheet>
