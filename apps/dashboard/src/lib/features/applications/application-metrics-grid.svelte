<script lang="ts">
  import type { Component } from 'svelte';
  import { ArrowRight, Building2, ClipboardList, KeyRound, ShieldCheck } from '@lucide/svelte';
  import { Card, CardContent } from '@mulverse/ui/components/ui/card';
  import { Link } from '@mulverse/ui/components/ui/link';

  type MetricResource = 'customers' | 'plans' | 'entitlements' | 'limits' | 'licenses' | 'keys' | 'releases' | 'trials';
  type Metric = {
    title: string;
    resource: MetricResource;
    count: number | null;
  };
  type Props = {
    metrics: Metric[];
    applicationPath: string;
    loading: boolean;
    unavailableLabel: string;
    viewDetailsLabel: string;
  };

  let { metrics, applicationPath, loading, unavailableLabel, viewDetailsLabel }: Props = $props();
  const icons: Record<MetricResource, Component> = {
    customers: Building2,
    plans: ShieldCheck,
    entitlements: ShieldCheck,
    limits: ClipboardList,
    licenses: KeyRound,
    keys: KeyRound,
    releases: ClipboardList,
    trials: ClipboardList,
  };
</script>

<div class="grid grid-cols-6 gap-3 max-[1100px]:grid-cols-3 max-[811px]:grid-cols-2 max-[420px]:grid-cols-1">
  {#each metrics as metric (metric.resource)}
    {@const Icon = icons[metric.resource]}
    <Link
      class="block rounded-lg no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover:no-underline"
      variant="secondary"
      href={`${applicationPath}/${metric.resource}`}
    >
      <Card class="min-h-[108px] gap-0 border-border bg-card">
        <CardContent class="grid grid-cols-[1fr_auto] content-start gap-[7px] p-3.5">
          <span class="text-[10px] text-muted-foreground">{metric.title}</span><Icon size={17} class="text-muted-foreground" />
          {#if loading}
            <span class="col-span-full mt-[7px] h-7 w-16 animate-pulse rounded bg-muted" aria-hidden="true"></span>
          {:else}
            <strong class="col-span-full mt-[5px] text-[23px] font-semibold tracking-[-0.03em]">{metric.count === null ? '—' : metric.count}</strong>
          {/if}
          {#if !loading}<span class="col-span-full flex items-center gap-1 text-[9px] text-muted-foreground">{metric.count === null ? unavailableLabel : viewDetailsLabel} <ArrowRight size={13} class="text-primary rtl:rotate-180" /></span>{/if}
        </CardContent>
      </Card>
    </Link>
  {/each}
</div>
