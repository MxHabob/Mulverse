<script lang="ts">
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import { getContext } from "svelte";
import { Inbox } from "@lucide/svelte";
import type { ContactInquiry } from "@mulverse/sdk";
import { Badge } from "@mulverse/ui/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@mulverse/ui/components/ui/select";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
} from "#lib/core/dashboard-context.js";
import {
  companyEmployeesQueryOptions,
  contactInquiriesQueryOptions,
  updateContactInquiryMutationOptions,
} from "#lib/queries.js";
import * as m from "#lib/paraglide/messages.js";

const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
const queryClient = useQueryClient();

const inquiriesQuery = createQuery(() => contactInquiriesQueryOptions());
const employeesQuery = createQuery(() => companyEmployeesQueryOptions());
const updateInquiryMutation = createMutation(() =>
  updateContactInquiryMutationOptions(queryClient),
);

const inquiries = $derived(inquiriesQuery.data ?? []);
const employees = $derived(employeesQuery.data ?? []);
const loading = $derived(inquiriesQuery.isPending);

const assigneeItems = $derived([
  { value: "", label: m.inquiries_unassigned() },
  ...employees.map((emp) => ({
    value: emp.id,
    label: `${emp.first_name} ${emp.last_name}`,
  })),
]);

const statusItems = $derived([
  { value: "new", label: m.inquiries_status_new() },
  { value: "in_progress", label: m.inquiries_status_in_progress() },
  { value: "resolved", label: m.inquiries_status_resolved() },
  { value: "archived", label: m.inquiries_status_archived() },
]);

async function updateInquiry(
  inquiry: ContactInquiry,
  patch: { status?: string; assigned_employee_id?: string | null },
): Promise<void> {
  try {
    await updateInquiryMutation.mutateAsync({
      id: inquiry.id,
      input: patch,
    });
    dashboard.notify(m.inquiries_notify_updated(), "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : m.inquiries_notify_update_failed(),
      "error",
    );
  }
}
</script>

<div class="flex flex-col gap-5">
  {#if loading}
    <div class="py-12 text-center text-sm text-muted-foreground">{m.inquiries_loading()}</div>
  {:else if inquiries.length === 0}
    <div class="rounded-lg border border-dashed border-border/70 p-10 text-center text-sm text-muted-foreground">
      <Inbox class="mx-auto mb-2 opacity-60" size={20} />
      {m.inquiries_empty()}
    </div>
  {:else}
    <div class="flex flex-col gap-3">
      {#each inquiries as item (item.id)}
        <div class="rounded-lg border border-border/60 bg-card/40 p-4 space-y-3">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <Badge variant="outline" class="font-mono text-[10px] uppercase">
                  {item.inquiry_type}
                </Badge>
                <span class="font-semibold">{item.subject}</span>
              </div>
              <div class="text-xs text-muted-foreground">
                {item.full_name} ({item.email})
                {#if item.company_name} · {item.company_name}{/if}
              </div>
            </div>
            <div class="flex items-center gap-2">
              <Select
                type="single"
                items={assigneeItems}
                value={item.assigned_employee_id ?? ""}
                onValueChange={(value) =>
                  updateInquiry(item, {
                    assigned_employee_id: value || null,
                  })}
              >
                <SelectTrigger class="h-8 min-w-[130px] text-xs">
                  {assigneeItems.find((i) => i.value === (item.assigned_employee_id ?? ""))?.label ?? m.inquiries_unassigned()}
                </SelectTrigger>
                <SelectContent>
                  {#each assigneeItems as opt (opt.value)}
                    <SelectItem value={opt.value} label={opt.label}>{opt.label}</SelectItem>
                  {/each}
                </SelectContent>
              </Select>
              <Select
                type="single"
                items={statusItems}
                value={item.status}
                onValueChange={(value) =>
                  updateInquiry(item, { status: value })}
              >
                <SelectTrigger class="h-8 min-w-[120px] text-xs">
                  {statusItems.find((i) => i.value === item.status)?.label ?? m.inquiries_status_new()}
                </SelectTrigger>
                <SelectContent>
                  {#each statusItems as opt (opt.value)}
                    <SelectItem value={opt.value} label={opt.label}>{opt.label}</SelectItem>
                  {/each}
                </SelectContent>
              </Select>
            </div>
          </div>
          <p class="text-sm text-foreground/90 whitespace-pre-wrap">{item.message}</p>
        </div>
      {/each}
    </div>
  {/if}
</div>
