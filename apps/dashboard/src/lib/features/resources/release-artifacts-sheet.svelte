<script lang="ts">
  import { get } from 'svelte/store';
  import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
  import { X } from '@lucide/svelte';
  import type { ReleaseArtifact } from '@mulverse/sdk';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent } from '@mulverse/ui/components/ui/card';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import { auth } from '#lib/core/auth.js';
  import { m } from '#lib/paraglide/messages.js';
  import { uploadReleaseArtifact } from '#lib/api.js';
  import {
    dashboardQueryKeys,
    releaseArtifactsQueryOptions,
  } from '#lib/queries.js';
  import type { ArtifactUploadFormValues } from '#lib/schemas.js';
  import ArtifactUploadForm from '#lib/features/resources/artifact-upload-form.svelte';

  type Props = {
    open?: boolean;
    releaseId: string;
    version: string;
    onClose: () => void;
  };

  let { open = $bindable(false), releaseId, version, onClose }: Props = $props();
  const queryClient = useQueryClient();
  const artifactsQuery = createQuery(() => releaseArtifactsQueryOptions(releaseId));
  const uploadMutation = createMutation(() => ({
    mutationFn: ({
      file,
      values,
    }: {
      file: File;
      values: ArtifactUploadFormValues;
    }) => uploadReleaseArtifact<ReleaseArtifact>(
      releaseId,
      get(auth).token,
      file,
      values.platform,
      values.architecture,
      values.signature ?? '',
    ),
    onSuccess: () => queryClient.invalidateQueries({
      queryKey: dashboardQueryKeys.releaseArtifacts(releaseId),
    }),
  }));
  const artifacts = $derived(artifactsQuery.data ?? []);
  const error = $derived(
    artifactsQuery.error instanceof Error
      ? artifactsQuery.error.message
      : artifactsQuery.isError ? m.dashboard_release_artifacts_load_failed() : '',
  );

  async function upload(file: File, values: ArtifactUploadFormValues): Promise<void> {
    await uploadMutation.mutateAsync({ file, values });
  }

  function formatSize(size: number): string {
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${(size / 1024 / 1024).toFixed(1)} MB`;
  }
</script>

<Sheet bind:open>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 overflow-y-auto p-0" showCloseButton={false}>
    <SheetHeader class="sticky top-0 z-10 shrink-0 flex-row items-center justify-between border-b border-border bg-popover px-4 py-3">
      <div>
        <SheetTitle class="text-base font-semibold">{m.dashboard_release_artifacts()}</SheetTitle>
        <p class="mb-0 mt-1 text-[11px] text-muted-foreground">{version}</p>
      </div>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_close_dialog()} onclick={onClose}><X size={15} /></Button>
    </SheetHeader>
    <section class="grid gap-2 p-4" aria-label={m.dashboard_release_artifacts()}>
      <h2 class="m-0 text-xs font-semibold">{m.dashboard_existing_artifacts()}</h2>
      {#if artifactsQuery.isPending}
        {#each [1, 2] as item (item)}<Card class="h-[58px] animate-pulse border-border bg-muted/40" />{/each}
      {:else if error}
        <p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{error}</p>
      {:else if artifacts.length === 0}
        <p class="m-0 rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">{m.dashboard_no_release_artifacts()}</p>
      {:else}
        {#each artifacts as artifact (artifact.id)}
          <Card class="gap-0 rounded-md border-border bg-card px-3 py-2.5">
            <CardContent class="flex items-start justify-between gap-3 p-0">
              <div class="min-w-0">
                <p class="m-0 truncate text-xs font-medium">{artifact.file_name}</p>
                <p class="mb-0 mt-1 text-[10px] text-muted-foreground">{artifact.platform} · {artifact.architecture} · {formatSize(artifact.file_size_bytes)}</p>
                <p class="mb-0 mt-1 break-all font-mono text-[9px] text-muted-foreground">{artifact.checksum_sha256}</p>
              </div>
              <Badge variant={artifact.status === 'available' ? 'default' : 'secondary'}>{artifact.status}</Badge>
            </CardContent>
          </Card>
        {/each}
      {/if}
    </section>
    <ArtifactUploadForm loading={uploadMutation.isPending} onSubmit={upload} />
  </SheetContent>
</Sheet>
