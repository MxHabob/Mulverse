<script lang="ts">
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import { getContext } from "svelte";
import {
  Briefcase,
  FileText,
  Image,
  Inbox,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "@lucide/svelte";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Button } from "@mulverse/ui/components/ui/button";
import { Input } from "@mulverse/ui/components/ui/input";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
} from "#lib/core/dashboard-context.js";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import {
  deleteEditorialPostMutationOptions,
  editorialCategoriesQueryOptions,
  editorialOverviewQueryOptions,
  editorialPostsQueryOptions,
} from "#lib/queries.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "#lib/features/templates/compat/select.ts";
import * as tm from "#lib/features/templates/compat/messages.ts";

const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
const queryClient = useQueryClient();

const overviewQuery = createQuery(() => editorialOverviewQueryOptions());
const categoriesQuery = createQuery(() => editorialCategoriesQueryOptions());
const postsQuery = createQuery(() => editorialPostsQueryOptions());
const deletePostMutation = createMutation(() =>
  deleteEditorialPostMutationOptions(queryClient),
);

let searchQuery = $state("");
let statusFilter = $state("all");
let categoryFilter = $state("");

const isAr = $derived(getLocale() === "ar");

const overview = $derived(overviewQuery.data ?? null);
const categories = $derived.by(() => {
  const seen = new Set<string>();
  return (categoriesQuery.data ?? []).filter((c) => {
    if (!c?.id || seen.has(c.id)) return false;
    seen.add(c.id);
    return true;
  });
});
const posts = $derived.by(() => {
  const seen = new Set<string>();
  return (postsQuery.data ?? []).filter((p) => {
    if (!p?.id || seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
});
const loading = $derived(postsQuery.isPending);

const categoryMap = $derived(new Map(categories.map((c) => [c.id, c])));

const statusOptions = $derived([
  { value: "all", label: m.editorial_filter_all_statuses() },
  { value: "published", label: tm.editorial_status_published() },
  { value: "in_review", label: tm.editorial_status_review() },
  { value: "draft", label: tm.editorial_status_draft() },
  { value: "scheduled", label: m.editorial_status_scheduled() },
  { value: "archived", label: tm.editorial_status_archived() },
]);

const filteredPosts = $derived(
  posts.filter((p) => {
    if (statusFilter !== "all" && p.status !== statusFilter) return false;
    if (categoryFilter && p.category_id !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        p.title_en.toLowerCase().includes(q) ||
        p.title_ar.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
      );
    }
    return true;
  }),
);

async function deletePost(id: string): Promise<void> {
  try {
    await deletePostMutation.mutateAsync(id);
    dashboard.notify(tm.editorial_msg_saved(), "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : tm.editorial_err_save(),
      "error",
    );
  }
}
</script>

<div class="flex min-h-0 flex-1 flex-col gap-5">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <h1 class="text-2xl font-semibold tracking-tight">
      {m.dashboard_nav_editorial_studio()}
    </h1>
    <div class="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" href="/media-library" class="gap-1.5">
        <Image size={14} />
        {m.dashboard_nav_media_library()}
      </Button>
      <Button size="sm" href="/editorial/new" class="gap-1.5">
        <Plus size={14} />
        {m.editorial_page_new_article()}
      </Button>
    </div>
  </div>

  {#if overview}
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <div class="rounded-lg border border-border/60 bg-card/40 p-3.5">
        <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <FileText size={13} />
          {m.editorial_kpi_published()}
        </div>
        <div class="mt-1.5 text-2xl font-semibold">{overview.published_posts}</div>
      </div>
      <div class="rounded-lg border border-border/60 bg-card/40 p-3.5">
        <div class="text-xs text-muted-foreground">{m.editorial_kpi_drafts()}</div>
        <div class="mt-1.5 text-2xl font-semibold">{overview.draft_posts}</div>
      </div>
      <div class="rounded-lg border border-border/60 bg-card/40 p-3.5">
        <div class="text-xs text-muted-foreground">{m.editorial_kpi_in_review()}</div>
        <div class="mt-1.5 text-2xl font-semibold">{overview.in_review_posts}</div>
      </div>
      <div class="rounded-lg border border-border/60 bg-card/40 p-3.5">
        <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Sparkles size={13} />
          {m.editorial_kpi_press_assets()}
        </div>
        <div class="mt-1.5 text-2xl font-semibold">{overview.press_assets}</div>
      </div>
      <div class="rounded-lg border border-border/60 bg-card/40 p-3.5">
        <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Briefcase size={13} />
          {m.editorial_kpi_open_jobs()}
        </div>
        <div class="mt-1.5 text-2xl font-semibold">{overview.open_jobs}</div>
      </div>
      <div class="rounded-lg border border-border/60 bg-card/40 p-3.5">
        <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Inbox size={13} />
          {m.editorial_kpi_open_inquiries()}
        </div>
        <div class="mt-1.5 text-2xl font-semibold">{overview.open_inquiries}</div>
      </div>
    </div>
  {/if}

  <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
    <div class="relative min-w-0 flex-1">
      <Search size={14} class="absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
      <Input
        class="ps-9"
        placeholder={m.editorial_filter_search()}
        bind:value={searchQuery}
      />
    </div>
    <div class="flex flex-wrap items-center gap-2 sm:shrink-0">
      <Select type="single" bind:value={statusFilter}>
        <SelectTrigger class="h-9 min-w-[140px] text-xs">
          {statusOptions.find((o) => o.value === statusFilter)?.label ?? m.editorial_filter_all_statuses()}
        </SelectTrigger>
        <SelectContent>
          {#each statusOptions as opt (opt.value)}
            <SelectItem value={opt.value}>{opt.label}</SelectItem>
          {/each}
        </SelectContent>
      </Select>

      <Select type="single" bind:value={categoryFilter}>
        <SelectTrigger class="h-9 min-w-[150px] text-xs">
          {#if categoryFilter && categoryMap.get(categoryFilter)}
            {@const activeCat = categoryMap.get(categoryFilter)!}
            {isAr ? activeCat.name_ar : activeCat.name_en}
          {:else}
            {m.editorial_filter_all_categories()}
          {/if}
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">{m.editorial_filter_all_categories()}</SelectItem>
          {#each categories as cat (cat.id)}
            <SelectItem value={cat.id}>{isAr ? cat.name_ar : cat.name_en}</SelectItem>
          {/each}
        </SelectContent>
      </Select>
    </div>
  </div>

  {#if loading}
    <div class="py-12 text-center text-sm text-muted-foreground">
      {m.editorial_loading_posts()}
    </div>
  {:else if filteredPosts.length === 0}
    <div class="rounded-lg border border-dashed border-border/70 p-10 text-center">
      <p class="text-sm text-muted-foreground">{m.editorial_empty_filtered()}</p>
      <Button size="sm" href="/editorial/new" class="mt-4 gap-1.5">
        <Plus size={14} />
        {m.editorial_empty_cta()}
      </Button>
    </div>
  {:else}
    <div class="min-h-0 flex-1 overflow-x-auto rounded-lg border border-border/60">
      <table class="w-full min-w-[640px] text-start text-sm">
        <thead class="border-b border-border/60 bg-muted/40 text-xs uppercase text-muted-foreground">
          <tr>
            <th class="px-4 py-3 text-start">{m.editorial_table_title()}</th>
            <th class="px-4 py-3 text-start">{m.editorial_table_category()}</th>
            <th class="px-4 py-3 text-start">{m.editorial_table_type()}</th>
            <th class="px-4 py-3 text-start">{m.editorial_table_status()}</th>
            <th class="px-4 py-3 text-start">{m.editorial_table_updated()}</th>
            <th class="px-4 py-3 text-end">{m.editorial_table_actions()}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border/50">
          {#each filteredPosts as post (post.id)}
            {@const cat = categoryMap.get(post.category_id)}
            <tr class="hover:bg-muted/20">
              <td class="px-4 py-3">
                <a href="/editorial/{post.id}" class="font-medium hover:underline">
                  {isAr ? post.title_ar : post.title_en}
                </a>
                <div class="font-mono text-xs text-muted-foreground">/{post.slug}</div>
              </td>
              <td class="px-4 py-3 text-muted-foreground">
                {cat ? (isAr ? cat.name_ar : cat.name_en) : "—"}
              </td>
              <td class="px-4 py-3 font-mono text-xs uppercase">{post.post_type}</td>
              <td class="px-4 py-3">
                <Badge variant="outline" class="font-mono text-[11px] uppercase">
                  {post.status}
                </Badge>
              </td>
              <td class="px-4 py-3 font-mono text-xs text-muted-foreground">
                {new Date(post.updated_at).toLocaleDateString()}
              </td>
              <td class="px-4 py-3 text-end">
                <div class="flex items-center justify-end gap-1">
                  <Button variant="ghost" size="xs" href="/editorial/{post.id}">
                    {m.editorial_table_edit()}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={tm.common_action_delete()}
                    onclick={() => deletePost(post.id)}
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>
