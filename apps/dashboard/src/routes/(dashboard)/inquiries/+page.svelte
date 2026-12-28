<script lang="ts">
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import { getContext } from "svelte";
import { Inbox } from "@lucide/svelte";
import type { ContactInquiry } from "@mulverse/sdk";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
} from "#lib/core/dashboard-context.js";
import {
  companyEmployeesQueryOptions,
  contactInquiriesQueryOptions,
  updateContactInquiryMutationOptions,
} from "#lib/queries.js";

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

async function updateInquiry(
  inquiry: ContactInquiry,
  patch: { status?: string; assigned_employee_id?: string | null },
): Promise<void> {
  try {
    await updateInquiryMutation.mutateAsync({
      id: inquiry.id,
      input: patch,
    });
    dashboard.notify("Inquiry updated.", "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : "Failed to update inquiry.",
      "error",
    );
  }
}
</script>

<div class="flex flex-col gap-6">
  <div>
    <h1 class="text-2xl font-semibold tracking-tight">Corporate & Press Inquiries</h1>
    <p class="text-sm text-muted-foreground">
      Triage incoming enterprise, press, partnership, and general inquiries.
    </p>
  </div>

  {#if loading}
    <div class="py-12 text-center text-sm text-muted-foreground">Loading inquiries...</div>
  {:else if inquiries.length === 0}
    <div class="rounded-lg border border-dashed border-border/70 p-10 text-center text-sm text-muted-foreground">
      <Inbox class="mx-auto mb-2 opacity-60" size={20} />
      No inquiries received yet.
    </div>
  {:else}
    <div class="flex flex-col gap-3">
      {#each inquiries as item (item.id)}
        <div class="rounded-lg border border-border/60 bg-card/40 p-4 space-y-3">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <span class="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase text-primary">
                  {item.inquiry_type}
                </span>
                <span class="font-semibold">{item.subject}</span>
              </div>
              <div class="text-xs text-muted-foreground">
                {item.full_name} ({item.email})
                {#if item.company_name} · {item.company_name}{/if}
              </div>
            </div>
            <div class="flex items-center gap-2">
              <select
                class="h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={item.assigned_employee_id ?? ""}
                onchange={(e) =>
                  updateInquiry(item, {
                    assigned_employee_id: e.currentTarget.value || null,
                  })}
              >
                <option value="">Unassigned</option>
                {#each employees as emp (emp.id)}
                  <option value={emp.id}>{emp.first_name} {emp.last_name}</option>
                {/each}
              </select>
              <select
                class="h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={item.status}
                onchange={(e) =>
                  updateInquiry(item, { status: e.currentTarget.value })}
              >
                <option value="new">New</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
          <p class="text-sm text-foreground/90 whitespace-pre-wrap">{item.message}</p>
        </div>
      {/each}
    </div>
  {/if}
</div>
