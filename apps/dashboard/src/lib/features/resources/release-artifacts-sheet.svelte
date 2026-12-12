<script lang="ts">
import { get } from "svelte/store";
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import { X } from "@lucide/svelte";
import type { ReleaseArtifact } from "@mulverse/sdk";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Button } from "@mulverse/ui/components/ui/button";
import { Card, CardContent } from "@mulverse/ui/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@mulverse/ui/components/ui/sheet";
import { auth } from "#lib/core/auth.js";
import { m } from "#lib/paraglide/messages.js";
import { uploadReleaseArtifact } from "#lib/api.js";
import {
  dashboardQueryKeys,
  releaseArtifactsQueryOptions,
} from "#lib/queries.js";
import type { ArtifactUploadFormValues } from "#lib/schemas.js";
import ArtifactUploadForm from "#lib/features/resources/artifact-upload-form.svelte";
import ResourceDeleteDialog from "#lib/features/resources/resource-delete-dialog.svelte";

type Props = {
  open?: boolean;
  releaseId: string;
  version: string;
  status: "draft" | "published" | "withdrawn";
  onPublish: (artifactIds: string[]) => Promise<void>;
  onWithdraw: () => Promise<void>;
  onRestore: () => Promise<void>;
  onClose: () => void;
};

let {
  open = $bindable(false),
  releaseId,
  version,
  status,
  onPublish,
  onWithdraw,
  onRestore,
  onClose,
}: Props = $props();
const queryClient = useQueryClient();
const artifactsQuery = createQuery(() =>
  releaseArtifactsQueryOptions(releaseId),
);
const uploadMutation = createMutation(() => ({
  mutationFn: ({ values }: { values: ArtifactUploadFormValues }) =>
    uploadReleaseArtifact<ReleaseArtifact>(releaseId, get(auth).token, {
      ...values,
      signature: values.signature?.trim() || null,
    }),
  onSuccess: () =>
    queryClient.invalidateQueries({
      queryKey: dashboardQueryKeys.releaseArtifacts(releaseId),
    }),
}));
let confirmOpen = $state(false);
let confirmAction = $state<
  "register" | "publish" | "withdraw" | "restore" | null
>(null);
let confirmPending = $state(false);
let confirmError = $state("");
let pendingValues = $state<ArtifactUploadFormValues | null>(null);
let activeTab = $state<"artifacts" | "register">("artifacts");
let artifactPage = $state(0);
const artifacts = $derived(artifactsQuery.data ?? []);
const pageSize = 6;
const pageCount = $derived(Math.max(1, Math.ceil(artifacts.length / pageSize)));
const visibleArtifacts = $derived(
  artifacts.slice(artifactPage * pageSize, (artifactPage + 1) * pageSize),
);
const error = $derived(
  artifactsQuery.error instanceof Error
    ? artifactsQuery.error.message
    : artifactsQuery.isError
      ? m.dashboard_release_artifacts_load_failed()
      : "",
);

async function upload(values: ArtifactUploadFormValues): Promise<void> {
  pendingValues = values;
  confirmAction = "register";
  confirmError = "";
  confirmOpen = true;
}

function requestPublish(): void {
  confirmAction = "publish";
  confirmError = "";
  confirmOpen = true;
}

function requestWithdraw(): void {
  confirmAction = "withdraw";
  confirmError = "";
  confirmOpen = true;
}

async function confirmActionNow(): Promise<void> {
  if (!confirmAction || confirmPending) return;
  confirmPending = true;
  confirmError = "";
  try {
    if (confirmAction === "register" && pendingValues) {
      await uploadMutation.mutateAsync({ values: pendingValues });
      activeTab = "artifacts";
      artifactPage = 0;
    } else if (confirmAction === "publish") {
      await onPublish(
        artifacts
          .filter((artifact) => artifact.status === "available")
          .map((artifact) => artifact.id),
      );
    } else if (confirmAction === "withdraw") {
      await onWithdraw();
    } else if (confirmAction === "restore") {
      await onRestore();
    }
    confirmOpen = false;
    confirmAction = null;
    pendingValues = null;
  } catch (reason) {
    confirmError =
      reason instanceof Error ? reason.message : m.dashboard_action_failed();
  } finally {
    confirmPending = false;
  }
}

const confirmCopy = $derived(
  confirmAction === "publish"
    ? {
        title: m.dashboard_publish_release(),
        description: m.dashboard_confirm_publish_release(),
        label: m.dashboard_publish_release(),
      }
    : confirmAction === "withdraw"
      ? {
          title: m.dashboard_withdraw_release(),
          description: m.dashboard_confirm_withdraw_release(),
          label: m.dashboard_withdraw_release(),
        }
      : confirmAction === "restore"
        ? {
            title: m.dashboard_restore_release(),
            description: m.dashboard_confirm_restore_release(),
            label: m.dashboard_restore_release(),
          }
        : {
            title: m.dashboard_register_release_artifact(),
            description: m.dashboard_confirm_register_release_artifact(),
            label: m.dashboard_register_release_artifact(),
          },
);

function formatSize(size: number): string {
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}
</script>

<Sheet bind:open>
  <SheetContent side="end" class="flex h-full max-h-full max-w-[680px] flex-col gap-0 overflow-hidden p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border bg-popover px-4 py-3">
      <div>
        <SheetTitle class="text-base font-semibold">{m.dashboard_release_artifacts()}</SheetTitle>
        <p class="mb-0 mt-1 text-[11px] text-muted-foreground">{version}</p>
      </div>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_close_dialog()} onclick={onClose}><X size={15} /></Button>
    </SheetHeader>
    <div class="grid shrink-0 grid-cols-2 gap-2 border-b border-border px-4 py-2">
      <Button type="button" variant={activeTab === "artifacts" ? "default" : "outline"} onclick={() => activeTab = "artifacts"}>{m.dashboard_existing_artifacts()} ({artifacts.length})</Button>
      <Button type="button" variant={activeTab === "register" ? "default" : "outline"} onclick={() => activeTab = "register"}>{m.dashboard_register_release_artifact()}</Button>
    </div>
    {#if activeTab === "artifacts"}
      <section class="grid min-h-0 flex-1 content-start gap-2 overflow-hidden px-4 py-3" aria-label={m.dashboard_release_artifacts()}>
        <h2 class="m-0 text-xs font-semibold">{m.dashboard_existing_artifacts()}</h2>
        {#if artifactsQuery.isPending}
          <div class="grid grid-cols-2 gap-2">{#each [1, 2, 3, 4] as item (item)}<Card class="h-[62px] animate-pulse border-border bg-muted/40" />{/each}</div>
        {:else if error}
          <p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{error}</p>
        {:else if artifacts.length === 0}
          <p class="m-0 rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">{m.dashboard_no_release_artifacts()}</p>
        {:else}
          <div class="grid grid-cols-2 content-start gap-2">
            {#each visibleArtifacts as artifact (artifact.id)}
              <Card class="min-w-0 gap-0 rounded-md border-border bg-card px-2.5 py-2">
                <CardContent class="flex min-w-0 items-start justify-between gap-2 p-0">
                  <div class="min-w-0">
                    <p class="m-0 truncate text-xs font-medium" title={artifact.file_name}>{artifact.file_name}</p>
                    <p class="mb-0 mt-1 truncate text-[10px] text-muted-foreground" title={`${artifact.component || "-"} · ${artifact.format || "-"} · ${artifact.platform} · ${artifact.architecture}`}>
                      {artifact.component || "-"} · {artifact.format || "-"} · {artifact.platform} · {artifact.architecture} · {formatSize(artifact.file_size_bytes)}
                    </p>
                    <p class="mb-0 mt-1 truncate font-mono text-[9px] text-muted-foreground" title={artifact.checksum_sha256}>{artifact.checksum_sha256}</p>
                  </div>
                  <Badge class="shrink-0" variant={artifact.status === 'available' ? 'default' : 'secondary'}>{artifact.status}</Badge>
                </CardContent>
              </Card>
            {/each}
          </div>
          {#if pageCount > 1}
            <div class="flex items-center justify-between">
              <Button type="button" size="sm" variant="outline" disabled={artifactPage === 0} onclick={() => artifactPage -= 1}>{m.dashboard_previous()}</Button>
              <span class="text-xs text-muted-foreground">{artifactPage + 1} / {pageCount}</span>
              <Button type="button" size="sm" variant="outline" disabled={artifactPage + 1 >= pageCount} onclick={() => artifactPage += 1}>{m.dashboard_next()}</Button>
            </div>
          {/if}
        {/if}
      </section>
    {:else}
      <ArtifactUploadForm loading={uploadMutation.isPending} onSubmit={upload} />
    {/if}
    <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
      {#if status === "draft"}
        <Button type="button" onclick={requestPublish}>{m.dashboard_publish_release()}</Button>
      {:else if status === "published"}
        <Button type="button" variant="destructive" onclick={requestWithdraw}>{m.dashboard_withdraw_release()}</Button>
      {:else if status === "withdrawn"}
        <Button type="button" onclick={() => {
          confirmAction = "restore";
          confirmError = "";
          confirmOpen = true;
        }}>{m.dashboard_restore_release()}</Button>
      {/if}
    </SheetFooter>
  </SheetContent>
</Sheet>

<ResourceDeleteDialog
  bind:open={confirmOpen}
  title={confirmCopy.title}
  description={confirmCopy.description}
  confirmLabel={confirmCopy.label}
  pending={confirmPending}
  error={confirmError}
  onConfirm={() => void confirmActionNow()}
  onClose={() => {
    if (confirmPending) return;
    confirmOpen = false;
    confirmAction = null;
    pendingValues = null;
  }}
/>
