<script lang="ts">
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import { getContext } from "svelte";
import { Briefcase, Plus, Trash2, Users } from "@lucide/svelte";
import type { JobApplication, JobPosting } from "@mulverse/sdk";
import { Button } from "@mulverse/ui/components/ui/button";
import { Input } from "@mulverse/ui/components/ui/input";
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
    dashboard.notify("Job posting published.", "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : "Failed to create job posting.",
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
    dashboard.notify(`Job marked ${nextStatus}.`, "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : "Failed to update job.",
      "error",
    );
  }
}

async function deleteJob(id: string): Promise<void> {
  try {
    await deleteJobMutation.mutateAsync(id);
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : "Failed to delete job.",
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
    dashboard.notify("Application status updated.", "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : "Failed to update application.",
      "error",
    );
  }
}
</script>

<div class="flex flex-col gap-6">
  <div class="flex flex-wrap items-center justify-between gap-4">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">Careers & Talent Pipeline</h1>
      <p class="text-sm text-muted-foreground">
        Manage open positions, hiring managers, and candidate applications.
      </p>
    </div>
    <Button size="sm" onclick={() => (showCreate = !showCreate)} class="gap-1.5">
      <Plus size={14} />
      New Job Posting
    </Button>
  </div>

  <div class="flex items-center gap-2 border-b border-border/60 pb-2">
    <Button
      variant={activeTab === "jobs" ? "default" : "ghost"}
      size="sm"
      onclick={() => (activeTab = "jobs")}
      class="gap-1.5"
    >
      <Briefcase size={14} />
      Positions ({jobs.length})
    </Button>
    <Button
      variant={activeTab === "applications" ? "default" : "ghost"}
      size="sm"
      onclick={() => (activeTab = "applications")}
      class="gap-1.5"
    >
      <Users size={14} />
      Applications ({applications.length})
    </Button>
  </div>

  {#if showCreate}
    <form
      onsubmit={createJob}
      class="grid grid-cols-1 gap-3 rounded-lg border border-border/70 bg-card/50 p-4 sm:grid-cols-2"
    >
      <Input placeholder="Role Title (EN)" bind:value={titleEn} required />
      <Input placeholder="المسمى الوظيفي (AR)" dir="rtl" bind:value={titleAr} />
      <Input placeholder="Slug (e.g. staff-systems-engineer)" dir="ltr" bind:value={slug} />
      <select class="h-9 rounded-md border border-input bg-background px-2.5 text-sm" bind:value={departmentId}>
        <option value="">Select Department</option>
        {#each departments as dept (dept.id)}
          <option value={dept.id}>{dept.name}</option>
        {/each}
      </select>
      <Input placeholder="Location (EN)" bind:value={locationEn} />
      <Input placeholder="الموقع (AR)" dir="rtl" bind:value={locationAr} />
      <select class="h-9 rounded-md border border-input bg-background px-2.5 text-sm" bind:value={workMode}>
        <option value="hybrid">Hybrid</option>
        <option value="remote">Remote</option>
        <option value="onsite">On-site</option>
      </select>
      <select class="h-9 rounded-md border border-input bg-background px-2.5 text-sm" bind:value={hiringManagerId}>
        <option value="">Hiring Manager (Optional)</option>
        {#each employees as emp (emp.id)}
          <option value={emp.id}>{emp.first_name} {emp.last_name}</option>
        {/each}
      </select>
      <Textarea class="sm:col-span-2" rows={2} placeholder="Role Summary (EN)" bind:value={summaryEn} required />
      <Textarea class="sm:col-span-2" rows={2} dir="rtl" placeholder="ملخص الدور الوظيفي (AR)" bind:value={summaryAr} />
      <div class="sm:col-span-2 flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onclick={() => (showCreate = false)}>Cancel</Button>
        <Button type="submit" size="sm" loading={createJobMutation.isPending}>Publish Role</Button>
      </div>
    </form>
  {/if}

  {#if loading}
    <div class="py-12 text-center text-sm text-muted-foreground">Loading...</div>
  {:else if activeTab === "jobs"}
    <div class="grid grid-cols-1 gap-3">
      {#each jobs as job (job.id)}
        <div class="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border/60 bg-card/40 p-4">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <span class="font-semibold">{job.title_en}</span>
              <span class="rounded-full border border-border px-2 py-0.5 font-mono text-[11px] uppercase">
                {job.status}
              </span>
            </div>
            <div class="text-xs text-muted-foreground">
              {job.location_en} · {job.work_mode} · {job.employment_type}
            </div>
          </div>
          <div class="flex items-center gap-2">
            <select
              class="h-8 rounded-md border border-input bg-background px-2 text-xs"
              value={job.status}
              onchange={(e) => updateJobStatus(job, e.currentTarget.value)}
            >
              <option value="draft">Draft</option>
              <option value="open">Open</option>
              <option value="paused">Paused</option>
              <option value="closed">Closed</option>
            </select>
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
          <select
            class="h-8 rounded-md border border-input bg-background px-2 text-xs"
            value={app.status}
            onchange={(e) => updateApplicationStatus(app, e.currentTarget.value)}
          >
            <option value="submitted">Submitted</option>
            <option value="reviewing">Reviewing</option>
            <option value="interview">Interview</option>
            <option value="offer">Offer</option>
            <option value="hired">Hired</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      {/each}
    </div>
  {/if}
</div>
