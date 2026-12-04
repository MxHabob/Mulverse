<script lang="ts">
  import { page } from '$app/state';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card } from '@mulverse/ui/components/ui/card';
  import MulverseBrand from '#lib/components/mulverse-brand.svelte';
  import { m } from '#lib/paraglide/messages.js';
  import type { ErrorProps } from './$types';

  let { error }: ErrorProps = $props();
</script>

<svelte:head>
  <title>{m.dashboard_error_title()} · Mulverse</title>
</svelte:head>

<main class="flex min-h-screen items-center justify-center bg-background p-[26px]">
  <Card class="w-full max-w-[390px] gap-0 rounded-xl border-border bg-card p-[29px] shadow-[var(--shadow-sm)]" role="alert">
    <div class="mb-3 flex items-center">
      <MulverseBrand variant="horizontal" size="sm" priority />
    </div>
    <h1 class="mt-1 mb-[5px] text-[21px] font-semibold tracking-[-0.035em] rtl:tracking-normal">{m.dashboard_error_heading()}</h1>
    <p class="mt-0 mb-[22px] text-[11px] text-muted-foreground">{error?.message || m.dashboard_request_failed({ status: page.status })}</p>
    <Button class="w-full" href="/">{m.dashboard_back_to_applications()}</Button>
  </Card>
</main>
