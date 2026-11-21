<script lang="ts">
  import { page } from '$app/state';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card } from '@mulverse/ui/components/ui/card';
  import type { ErrorProps } from './$types';

  let { error }: ErrorProps = $props();
</script>

<svelte:head>
  <title>Something went wrong · Mulverse</title>
</svelte:head>

<main class="flex min-h-screen items-center justify-center bg-background p-[26px]">
  <Card class="w-full max-w-[390px] gap-0 rounded-lg border-border bg-card p-[29px] shadow-[var(--shadow-sm)]" role="alert">
    <div class="text-[9px] font-semibold tracking-[0.1em] text-primary">MULVERSE PLATFORM</div>
    <h1 class="mt-2.5 mb-[5px] text-[21px] font-semibold tracking-[-0.035em]">We couldn't load this page</h1>
    <p class="mt-0 mb-[22px] text-[11px] text-muted-foreground">{error?.message || `Request failed (${page.status}).`}</p>
    <Button class="w-full" href="/">Back to applications</Button>
  </Card>
</main>
