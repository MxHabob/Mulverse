<script lang="ts">
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import { getContext } from "svelte";
import {
  FileText,
  Image,
  Inbox,
  Briefcase,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "@lucide/svelte";
import { Button } from "@mulverse/ui/components/ui/button";
import { Input } from "@mulverse/ui/components/ui/input";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
} from "#lib/core/dashboard-context.js";
import {
  deleteEditorialPostMutationOptions,
  editorialCategoriesQueryOptions,
  editorialOverviewQueryOptions,
  editorialPostsQueryOptions,
} from "#lib/queries.js";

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

const categoryNameMap = $derived(
  new Map(categories.map((c) => [c.id, c.name_en])),
);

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
    dashboard.notify("Post deleted.", "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : "Failed to delete post.",
      "error",
    );
  }
}
</script>

<div class="flex min-h-0 flex-1 flex-col gap-6">
  <div class="flex flex-wrap items-center justify-between gap-4">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">Editorial Studio</h1>
      <p class="text-sm text-muted-foreground">
        Manage newsroom articles, product announcements, research papers, and events.
      </p>
    </div>
    <div class="flex items-center gap-2">
      <Button variant="outline" size="sm" href="/media-library" class="gap-1.5">
        <Image size={14} />
        Media & Press Kit
      </Button>
      <Button size="sm" href="/editorial/new" class="gap-1.5">
        <Plus size={14} />
        New Article
      </Button>
    </div>
  </div>

  {#if overview}
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <div class="rounded-lg border border-border/60 bg-card/40 p-3.5">
        <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <FileText size={13} />
          Published
        </div>
        <div class="mt-1 text-2xl font-semibold">{overview.published_posts}</div>
      </div>
      <div class="rounded-lg border border-border/60 bg-card/40 p-3.5">
        <div class="text-xs text-muted-foreground">Drafts</div>
        <div class="mt-1 text-2xl font-semibold">{overview.draft_posts}</div>
      </div>
      <div class="rounded-lg border border-border/60 bg-card/40 p-3.5">
        <div class="text-xs text-muted-foreground">In Review</div>
        <div class="mt-1 text-2xl font-semibold">{overview.in_review_posts}</div>
      </div>
      <div class="rounded-lg border border-border/60 bg-card/40 p-3.5">
        <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Sparkles size={13} />
          Press Assets
        </div>
        <div class="mt-1 text-2xl font-semibold">{overview.press_assets}</div>
      </div>
      <div class="rounded-lg border border-border/60 bg-card/40 p-3.5">
        <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Briefcase size={13} />
          Open Jobs
        </div>
        <div class="mt-1 text-2xl font-semibold">{overview.open_jobs}</div>
      </div>
      <div class="rounded-lg border border-border/60 bg-card/40 p-3.5">
        <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Inbox size={13} />
          Open Inquiries
        </div>
        <div class="mt-1 text-2xl font-semibold">{overview.open_inquiries}</div>
      </div>
    </div>
  {/if}

  <div class="flex flex-wrap items-center gap-3">
    <div class="relative flex-1 min-w-[220px]">
      <Search size={14} class="absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
      <Input
        class="ps-9"
        placeholder="Search by title or slug..."
        bind:value={searchQuery}
      />
    </div>
    <select
      class="h-9 rounded-md border border-input bg-background px-3 text-sm"
      bind:value={statusFilter}
    >
      <option value="all">All Statuses</option>
      <option value="published">Published</option>
      <option value="in_review">In Review</option>
      <option value="draft">Draft</option>
      <option value="scheduled">Scheduled</option>
      <option value="archived">Archived</option>
    </select>
    <select
      class="h-9 rounded-md border border-input bg-background px-3 text-sm"
      bind:value={categoryFilter}
    >
      <option value="">All Categories</option>
      {#each categories as cat (cat.id)}
        <option value={cat.id}>{cat.name_en}</option>
      {/each}
    </select>
  </div>

  {#if loading}
    <div class="py-12 text-center text-sm text-muted-foreground">Loading editorial posts...</div>
  {:else if filteredPosts.length === 0}
    <div class="rounded-lg border border-dashed border-border/70 p-10 text-center">
      <p class="text-sm text-muted-foreground">No editorial posts match your filter.</p>
      <Button size="sm" href="/editorial/new" class="mt-4 gap-1.5">
        <Plus size={14} />
        Create your first article
      </Button>
    </div>
  {:else}
    <div class="min-h-0 flex-1 overflow-auto rounded-lg border border-border/60">
      <table class="w-full text-start text-sm">
        <thead class="border-b border-border/60 bg-muted/40 text-xs uppercase text-muted-foreground">
          <tr>
            <th class="px-4 py-3 text-start">Title</th>
            <th class="px-4 py-3 text-start">Category</th>
            <th class="px-4 py-3 text-start">Type</th>
            <th class="px-4 py-3 text-start">Status</th>
            <th class="px-4 py-3 text-start">Updated</th>
            <th class="px-4 py-3 text-end">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border/50">
          {#each filteredPosts as post (post.id)}
            <tr class="hover:bg-muted/20">
              <td class="px-4 py-3">
                <a href="/editorial/{post.id}" class="font-medium hover:underline">
                  {post.title_en}
                </a>
                <div class="font-mono text-xs text-muted-foreground">/{post.slug}</div>
              </td>
              <td class="px-4 py-3 text-muted-foreground">
                {categoryNameMap.get(post.category_id) ?? "—"}
              </td>
              <td class="px-4 py-3 font-mono text-xs uppercase">{post.post_type}</td>
              <td class="px-4 py-3">
                <span class="rounded-full border border-border px-2 py-0.5 font-mono text-[11px] uppercase">
                  {post.status}
                </span>
              </td>
              <td class="px-4 py-3 font-mono text-xs text-muted-foreground">
                {new Date(post.updated_at).toLocaleDateString()}
              </td>
              <td class="px-4 py-3 text-end">
                <div class="flex items-center justify-end gap-1">
                  <Button variant="ghost" size="xs" href="/editorial/{post.id}">
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    title="Delete"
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
