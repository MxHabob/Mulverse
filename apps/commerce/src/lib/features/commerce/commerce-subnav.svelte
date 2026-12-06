<script lang="ts">
  import { goto } from '$app/navigation';
  import { getContext } from 'svelte';
  import {
    ChevronRight,
    Lock,
    RefreshCw,
    ShieldAlert,
    ShieldCheck,
  } from '@lucide/svelte';
  import type { CommerceOverviewDto } from '#lib/commerce-sdk/index.js';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent } from '@mulverse/ui/components/ui/card';
  import { Link } from '@mulverse/ui/components/ui/link';
  import MulverseBrand from '#lib/components/mulverse-brand.svelte';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import { m } from '#lib/paraglide/messages.js';
  import { formatNumber } from './commerce-utils.js';

  type Crumb = {
    label: string;
    href?: string;
  };

  type Props = {
    activeTab: 'suppliers' | 'offers' | 'compare' | 'catalog' | 'pricing' | 'publish';
    overview?: CommerceOverviewDto;
    accessDenied?: boolean;
    onRefresh?: () => void;
    refreshing?: boolean;
    title?: string;
    subtitle?: string;
    breadcrumbs?: Crumb[];
  };

  let {
    activeTab: _activeTab,
    overview,
    accessDenied = false,
    onRefresh,
    refreshing = false,
    title,
    subtitle,
    breadcrumbs = [],
  }: Props = $props();

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const locale = $derived(dashboard.state.locale.current);

  function tr(fn: () => string): string {
    void locale;
    return fn();
  }
</script>

<header class="flex min-w-0 flex-col gap-3.5">
  {#if breadcrumbs.length > 0}
    <nav class="flex flex-wrap items-center gap-1.5 text-[11.5px] text-muted-foreground" aria-label={locale === 'ar' ? 'مسار التنقل' : 'Breadcrumb'}>
      {#each breadcrumbs as crumb, idx (`${idx}-${crumb.href ?? ''}`)}
        {#if idx > 0}
          <ChevronRight size={12} class="shrink-0 text-muted-foreground/50 rtl:rotate-180" aria-hidden="true" />
        {/if}
        {#if crumb.href}
          <Link
            href={crumb.href}
            class="transition-colors hover:text-foreground hover:no-underline"
          >
            {crumb.label}
          </Link>
        {:else}
          <span class="font-medium text-foreground">{crumb.label}</span>
        {/if}
      {/each}
    </nav>
  {/if}

  <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
    <div class="flex min-w-0 flex-1 items-start gap-3">
      <div class="hidden size-10 shrink-0 place-items-center rounded-xl border border-[var(--dash-hairline-strong)] bg-[var(--dash-surface-elevated)] sm:grid">
        <MulverseBrand variant="symbol" size="sm" />
      </div>
      <div class="flex min-w-0 flex-1 flex-col gap-1">
        <div class="flex flex-wrap items-center gap-2">
          <h1 class="m-0 text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            {title ?? tr(m.dashboard_commerce_console)}
          </h1>
          <Badge variant="outline" class="gap-1 border-[var(--dash-hairline-strong)] text-[10.5px] font-medium">
            <ShieldCheck size={11} class="text-[var(--store-verified)]" aria-hidden="true" />
            <span>{tr(m.commerce_readonly_badge)}</span>
          </Badge>
          {#if overview}
            {#if overview.published_version}
              <Badge variant="lime" class="dash-nums font-mono text-[10.5px]">
                {locale === 'ar'
                  ? `منشور v${formatNumber(overview.published_version, locale)}`
                  : `Live v${formatNumber(overview.published_version, locale)}`}
              </Badge>
            {:else}
              <Badge variant="secondary" class="text-[10.5px]">
                {locale === 'ar' ? 'غير منشور بعد' : 'Not published yet'}
              </Badge>
            {/if}
          {/if}
        </div>
        <p class="m-0 max-w-2xl text-xs leading-relaxed text-muted-foreground">
          {subtitle ?? tr(m.commerce_subtitle)}
        </p>
      </div>
    </div>

    <div class="flex shrink-0 flex-wrap items-center gap-2">
      {#if overview}
        <div class="dash-glass-pill hidden items-center gap-2.5 rounded-full px-3 py-1.5 text-[11px] text-muted-foreground xl:inline-flex">
          <span class="inline-flex items-center gap-1.5">
            <Lock size={11} class={overview.vault_configured ? 'text-[var(--store-verified)]' : 'text-destructive'} aria-hidden="true" />
            <span class="text-foreground/90">
              {overview.vault_configured ? tr(m.commerce_vault_ready) : tr(m.commerce_vault_missing)}
            </span>
          </span>
          <span class="h-3 w-px bg-[var(--dash-hairline-strong)]" aria-hidden="true"></span>
          <span>
            {overview.mfa_required ? tr(m.commerce_mfa_enforced) : tr(m.commerce_mfa_optional)}
          </span>
          <span class="h-3 w-px bg-[var(--dash-hairline-strong)]" aria-hidden="true"></span>
          <span>
            {overview.sync_scheduler_enabled ? tr(m.commerce_scheduler_on) : tr(m.commerce_scheduler_off)}
          </span>
        </div>
      {/if}
      {#if onRefresh}
        <Button
          size="sm"
          variant="outline"
          class="rounded-xl"
          onclick={onRefresh}
          disabled={refreshing}
          aria-label={tr(m.commerce_refresh)}
        >
          <RefreshCw size={13} class={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
          <span>{tr(m.commerce_refresh)}</span>
        </Button>
      {/if}
    </div>
  </div>

  {#if accessDenied}
    <Card class="border-destructive/40 bg-destructive/5">
      <CardContent class="flex flex-wrap items-center justify-between gap-3 p-4">
        <div class="flex min-w-0 flex-1 items-start gap-2.5">
          <ShieldAlert size={18} class="mt-0.5 shrink-0 text-destructive" aria-hidden="true" />
          <div class="flex min-w-0 flex-col gap-0.5">
            <p class="m-0 text-sm font-semibold text-foreground">{tr(m.commerce_access_denied_title)}</p>
            <p class="m-0 text-xs text-muted-foreground">{tr(m.commerce_access_denied_help)}</p>
          </div>
        </div>
        <Button size="sm" variant="outline" onclick={() => void goto('/settings')}>
          {tr(m.commerce_open_settings)}
        </Button>
      </CardContent>
    </Card>
  {/if}
</header>
