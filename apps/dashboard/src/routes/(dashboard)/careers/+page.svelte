<script lang="ts">
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import { getContext } from "svelte";
import { Briefcase, Plus, Trash2, Users, X } from "@lucide/svelte";
import type { JobApplication, JobPosting } from "@mulverse/sdk";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Button } from "@mulverse/ui/components/ui/button";
import { Input } from "@mulverse/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@mulverse/ui/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@mulverse/ui/components/ui/sheet";
import { Textarea } from "@mulverse/ui/components/ui/textarea";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
} from "#lib/core/dashboard-context.js";
import {
  companyDepartmentsQueryOptions,
  companyEmployeesQueryOptions,
  createJobPostingMutationOptions,
  deleteJobPostingMutationOptions,
  jobApplicationsQueryOptions,
  jobPostingsQueryOptions,
  updateJobApplicationMutationOptions,
  updateJobPostingMutationOptions,
} from "#lib/queries.js";
import * as m from "#lib/paraglide/messages.js";

const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
const queryClient = useQueryClient();

const jobsQuery = createQuery(() => jobPostingsQueryOptions());
const applicationsQuery = createQuery(() => jobApplicationsQueryOptions());
const departmentsQuery = createQuery(() => companyDepartmentsQueryOptions());
const employeesQuery = createQuery(() => companyEmployeesQueryOptions());

const createJobMutation = createMutation(() =>
  createJobPostingMutationOptions(queryClient),
);
const updateJobMutation = createMutation(() =>
  updateJobPostingMutationOptions(queryClient),
);
const deleteJobMutation = createMutation(() =>
  deleteJobPostingMutationOptions(queryClient),
);
const updateApplicationMutation = createMutation(() =>
  updateJobApplicationMutationOptions(queryClient),
);

const jobs = $derived(jobsQuery.data ?? []);
const applications = $derived(applicationsQuery.data ?? []);
const departments = $derived(departmentsQuery.data ?? []);
const employees = $derived(employeesQuery.data ?? []);
const loading = $derived(jobsQuery.isPending || applicationsQuery.isPending);

let activeTab = $state<"jobs" | "applications">("jobs");
let showCreate = $state(false);
let titleEn = $state("");
let titleAr = $state("");
let slug = $state("");
let departmentId = $state("");
let locationEn = $state("Riyadh / Remote");
let locationAr = $state("الرياض / عن بُعد");
let employmentType = $state("full_time");
let workMode = $state("hybrid");
let summaryEn = $state("");
let summaryAr = $state("");
let hiringManagerId = $state("");

const departmentItems = $derived([
  { value: "", label: m.careers_select_department() },
  ...departments.map((d) => ({ value: d.id, label: d.name })),
]);

const workModeItems = $derived([
  { value: "hybrid", label: m.careers_work_hybrid() },
  { value: "remote", label: m.careers_work_remote() },
  { value: "onsite", label: m.careers_work_onsite() },
]);

const hiringManagerItems = $derived([
  { value: "", label: m.careers_hiring_manager_optional() },
  ...employees.map((e) => ({
    value: e.id,
    label: `${e.first_name} ${e.last_name}`,
  })),
]);

const jobStatusItems = $derived([
  { value: "draft", label: m.careers_status_draft() },
  { value: "open", label: m.careers_status_open() },
  { value: "paused", label: m.careers_status_paused() },
  { value: "closed", label: m.careers_status_closed() },
]);

const applicationStatusItems = $derived([
  { value: "submitted", label: m.careers_app_submitted() },
  { value: "reviewing", label: m.careers_app_reviewing() },
  { value: "interview", label: m.careers_app_interview() },
  { value: "offer", label: m.careers_app_offer() },
  { value: "hired", label: m.careers_app_hired() },
  { value: "rejected", label: m.careers_app_rejected() },
]);

async function createJob(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  try {
    await createJobMutation.mutateAsync({
      slug:
        slug.trim() ||
        titleEn
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, ""),
      title_en: titleEn.trim(),
      title_ar: titleAr.trim() || titleEn.trim(),
      department_id: departmentId || null,
      location_en: locationEn.trim(),
      location_ar: locationAr.trim(),
      employment_type: employmentType,
      work_mode: workMode,
      summary_en: summaryEn.trim(),
      summary_ar: summaryAr.trim() || summaryEn.trim(),
      description_json_en: JSON.stringify([
        { type: "paragraph", text: summaryEn.trim() },
      ]),
      description_json_ar: JSON.stringify([
        { type: "paragraph", text: summaryAr.trim() || summaryEn.trim() },
      ]),
      status: "open",
      hiring_manager_employee_id: hiringManagerId || null,
    });
    showCreate = false;
    titleEn = "";
    titleAr = "";
    slug = "";
    summaryEn = "";
    summaryAr = "";
    dashboard.notify(m.careers_notify_published(), "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : m.careers_notify_create_failed(),
      "error",
    );
  }
}

async function updateJobStatus(
  job: JobPosting,
  nextStatus: string,
): Promise<void> {
  try {
    await updateJobMutation.mutateAsync({
      id: job.id,
      input: { status: nextStatus },
    });
    dashboard.notify(m.careers_notify_status_updated(), "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : m.careers_notify_update_failed(),
      "error",
    );
  }
}

async function deleteJob(id: string): Promise<void> {
  try {
    await deleteJobMutation.mutateAsync(id);
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : m.careers_notify_delete_failed(),
      "error",
    );
  }
}

async function updateApplicationStatus(
  app: JobApplication,
  status: string,
): Promise<void> {
  try {
    await updateApplicationMutation.mutateAsync({
      id: app.id,
      input: { status },
    });
    dashboard.notify(m.careers_notify_app_updated(), "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : m.careers_notify_app_update_failed(),
      "error",
    );
  }
}
</script>

<div class="flex flex-col gap-5">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="flex items-center gap-2">
      <Button
        variant={activeTab === "jobs" ? "default" : "ghost"}
        size="sm"
        onclick={() => (activeTab = "jobs")}
        class="gap-1.5"
      >
        <Briefcase size={14} />
        {m.careers_tab_positions({ count: jobs.length })}
      </Button>
      <Button
        variant={activeTab === "applications" ? "default" : "ghost"}
        size="sm"
        onclick={() => (activeTab = "applications")}
        class="gap-1.5"
      >
        <Users size={14} />
        {m.careers_tab_applications({ count: applications.length })}
      </Button>
    </div>
    <Button size="sm" onclick={() => (showCreate = !showCreate)} class="gap-1.5">
      <Plus size={14} />
      {m.careers_new_job()}
    </Button>
  </div>

  {#if loading}
    <div class="py-12 text-center text-sm text-muted-foreground">{m.careers_loading()}</div>
  {:else if activeTab === "jobs"}
    <div class="grid grid-cols-1 gap-3">
      {#each jobs as job (job.id)}
        <div class="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border/60 bg-card/40 p-4">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <span class="font-semibold">{job.title_en}</span>
              <Badge variant="outline" class="font-mono text-[11px] uppercase">
                {job.status}
              </Badge>
            </div>
            <div class="text-xs text-muted-foreground">
              {job.location_en} · {job.work_mode} · {job.employment_type}
            </div>
          </div>
          <div class="flex items-center gap-2">
            <Select
              type="single"
              items={jobStatusItems}
              value={job.status}
              onValueChange={(value) => updateJobStatus(job, value)}
            >
              <SelectTrigger class="h-8 min-w-[110px] text-xs">
                {jobStatusItems.find((i) => i.value === job.status)?.label ?? m.careers_status_draft()}
              </SelectTrigger>
              <SelectContent>
                {#each jobStatusItems as item (item.value)}
                  <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
                {/each}
              </SelectContent>
            </Select>
            <Button variant="ghost" size="icon-xs" onclick={() => deleteJob(job.id)}>
              <Trash2 size={13} />
            </Button>
          </div>
        </div>
      {/each}
    </div>
  {:else}
    <div class="grid grid-cols-1 gap-3">
      {#each applications as app (app.id)}
        <div class="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border/60 bg-card/40 p-4">
          <div class="space-y-1">
            <div class="font-semibold">{app.full_name}</div>
            <div class="text-xs text-muted-foreground font-mono">{app.email}</div>
            {#if app.cover_letter}
              <p class="text-xs text-muted-foreground line-clamp-2 max-w-2xl">{app.cover_letter}</p>
            {/if}
          </div>
          <Select
            type="single"
            items={applicationStatusItems}
            value={app.status}
            onValueChange={(value) => updateApplicationStatus(app, value)}
          >
            <SelectTrigger class="h-8 min-w-[120px] text-xs">
              {applicationStatusItems.find((i) => i.value === app.status)?.label ?? m.careers_app_submitted()}
            </SelectTrigger>
            <SelectContent>
              {#each applicationStatusItems as item (item.value)}
                <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
              {/each}
            </SelectContent>
          </Select>
        </div>
      {/each}
    </div>
  {/if}
</div>

<Sheet bind:open={showCreate}>
  <SheetContent side="end" class="flex max-w-lg flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.careers_new_job()}</SheetTitle>
      <Button variant="ghost" size="icon-sm" aria-label={m.dashboard_close_dialog()} onclick={() => (showCreate = false)}>
        <X size={16} />
      </Button>
    </SheetHeader>
    <form onsubmit={createJob} class="flex min-h-0 flex-1 flex-col">
      <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
        <Input placeholder={m.careers_role_title_en()} bind:value={titleEn} required />
        <Input placeholder={m.careers_role_title_ar()} dir="rtl" bind:value={titleAr} />
        <Input placeholder={m.careers_slug_placeholder()} dir="ltr" bind:value={slug} />
        <Select type="single" items={departmentItems} bind:value={departmentId}>
          <SelectTrigger class="h-9 w-full text-sm">
            {departmentItems.find((i) => i.value === departmentId)?.label ?? m.careers_select_department()}
          </SelectTrigger>
          <SelectContent>
            {#each departmentItems as item (item.value)}
              <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
            {/each}
          </SelectContent>
        </Select>
        <Input placeholder={m.careers_location_en()} bind:value={locationEn} />
        <Input placeholder={m.careers_location_ar()} dir="rtl" bind:value={locationAr} />
        <Select type="single" items={workModeItems} bind:value={workMode}>
          <SelectTrigger class="h-9 w-full text-sm">
            {workModeItems.find((i) => i.value === workMode)?.label ?? m.careers_work_hybrid()}
          </SelectTrigger>
          <SelectContent>
            {#each workModeItems as item (item.value)}
              <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
            {/each}
          </SelectContent>
        </Select>
        <Select type="single" items={hiringManagerItems} bind:value={hiringManagerId}>
          <SelectTrigger class="h-9 w-full text-sm">
            {hiringManagerItems.find((i) => i.value === hiringManagerId)?.label ?? m.careers_hiring_manager_optional()}
          </SelectTrigger>
          <SelectContent>
            {#each hiringManagerItems as item (item.value)}
              <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
            {/each}
          </SelectContent>
        </Select>
        <Textarea rows={2} placeholder={m.careers_summary_en()} bind:value={summaryEn} required />
        <Textarea rows={2} dir="rtl" placeholder={m.careers_summary_ar()} bind:value={summaryAr} />
      </div>
      <div class="flex shrink-0 items-center justify-end gap-2 border-t border-border px-4 py-3">
        <Button type="button" variant="ghost" size="sm" onclick={() => (showCreate = false)}>{m.dashboard_cancel()}</Button>
        <Button type="submit" size="sm" loading={createJobMutation.isPending}>{m.careers_publish_role()}</Button>
      </div>
    </form>
  </SheetContent>
</Sheet>
