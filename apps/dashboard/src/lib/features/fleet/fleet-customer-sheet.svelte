<script lang="ts">
import { X } from "@lucide/svelte";
import { Button } from "@mulverse/ui/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@mulverse/ui/components/ui/sheet";
import type { DashboardLocale } from "#lib/core/dashboard-context.js";
import FleetCustomerForm from "#lib/features/fleet/fleet-customer-form.svelte";
import { m } from "#lib/paraglide/messages.js";
import type { FleetCustomerItem } from "#lib/queries.js";

type Props = {
  open: boolean;
  customer: FleetCustomerItem;
  locale: DashboardLocale;
  onClose: () => void;
};

let { open = $bindable(), customer, locale, onClose }: Props = $props();

const title = $derived(
  locale === "ar" && customer.customer_name_ar
    ? customer.customer_name_ar
    : customer.customer_name,
);
</script>

<Sheet bind:open onOpenChange={(next) => !next && onClose()}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{title}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_fleet_close()} onclick={onClose}>
        <X size={15} />
      </Button>
    </SheetHeader>
    {#if open}
      <FleetCustomerForm {customer} {locale} />
    {/if}
  </SheetContent>
</Sheet>
