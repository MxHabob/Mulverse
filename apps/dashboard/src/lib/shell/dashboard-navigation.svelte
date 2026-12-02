<script lang="ts">
  import { ArrowLeft, Languages, LogOut, Moon, Plus, RefreshCw, Search, Sun } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Link } from '@mulverse/ui/components/ui/link';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
  } from '@mulverse/ui/components/ui/select';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import { m } from '#lib/paraglide/messages.js';
  import type { ApplicationInstance, DashboardRecord } from '#lib/queries.js';
  import { resolveDashboardResource } from '#lib/routes.js';

  type Props = {
    activePath: string;
    applicationId: string;
    instanceId: string;
    applicationName: string;
    applications?: DashboardRecord[];
    instances?: ApplicationInstance[];
    instanceLoadError?: boolean;
    locale: DashboardLocale;
    userName: string;
    showSearch: boolean;
    showCreate: boolean;
    searchQuery?: string;
    syncing: boolean;
    darkTheme: boolean;
    onApplicationChange?: (applicationId: string) => void;
    onInstanceChange?: (instanceId: string) => void;
    onCreate: () => void;
    onSync: () => void;
    onTheme: () => void;
    onLocale: () => void;
    onLogout: () => void;
  };

  let {
    activePath,
    applicationId,
    instanceId,
    applicationName,
    applications = [],
    instances = [],
    instanceLoadError = false,
    locale,
    userName,
    showSearch,
    showCreate,
    searchQuery = $bindable(''),
    syncing,
    darkTheme,
    onApplicationChange,
    onInstanceChange,
    onCreate,
    onSync,
    onTheme,
    onLocale,
    onLogout,
  }: Props = $props();

  const workspaceGroups = $derived.by(() => {
    locale;
    return [
      {
        label: m.dashboard_workspace(),
        items: [
          { href: '/', label: m.dashboard_overview(), resource: 'overview' },
          { href: '/applications', label: m.dashboard_applications_title(), resource: 'applications' },
          { href: '/customers', label: m.dashboard_customers(), resource: 'customers' },
          { href: '/deployments', label: m.dashboard_deployments(), resource: 'deployments' },
          { href: '/integrations', label: m.dashboard_service_keys(), resource: 'integrations' },
        ],
      },
      {
        label: m.dashboard_company_teams(),
        items: [
          { href: '/departments', label: m.dashboard_departments(), resource: 'departments' },
          { href: '/employees', label: m.dashboard_employees(), resource: 'employees' },
          { href: '/roles', label: m.dashboard_company_roles(), resource: 'roles' },
          { href: '/users', label: m.dashboard_team_tab(), resource: 'users' },
          { href: '/trials', label: m.dashboard_trials(), resource: 'trials' },
          { href: '/audit', label: m.dashboard_audit_log(), resource: 'audit' },
          { href: '/settings', label: m.dashboard_settings(), resource: 'settings' },
        ],
      },
    ];
  });

  const applicationItems = $derived.by(() => {
    locale;
    const appPath = `/applications/${encodeURIComponent(applicationId)}`;
    const base = instanceId ? `${appPath}/instances/${encodeURIComponent(instanceId)}` : appPath;
    return [
      { href: base, label: m.dashboard_overview(), resource: 'app-overview' },
      { href: `${base}/customers`, label: m.dashboard_customers(), resource: 'customers' },
      { href: `${appPath}/plans`, label: m.dashboard_plans(), resource: 'plans' },
      { href: `${appPath}/entitlements`, label: m.dashboard_plan_entitlements(), resource: 'entitlements' },
      { href: `${appPath}/limits`, label: m.dashboard_plan_limits(), resource: 'limits' },
      { href: `${base}/licenses`, label: m.dashboard_licenses(), resource: 'licenses' },
      { href: `${base}/keys`, label: m.dashboard_application_keys(), resource: 'keys' },
      { href: `${appPath}/releases`, label: m.dashboard_releases(), resource: 'releases' },
      { href: `${base}/trials`, label: m.dashboard_trials(), resource: 'trials' },
    ];
  });

  const applicationOptions = $derived(applications.map((app) => ({
    label: String(app.name),
    value: String(app.id),
  })));
  const instanceOptions = $derived(instances.map((inst) => ({
    label: inst.environment ? `${inst.environment} · ${inst.customerName}` : inst.customerName,
    value: inst.id,
  })));

  function isActive(resource: string): boolean {
    if (resource === 'overview') return activePath === '/' || activePath === '/overview';
    if (resource === 'applications') return activePath === '/applications';
    return resolveDashboardResource(activePath, applicationId) === resource;
  }

  function isApplicationItemActive(resource: string): boolean {
    if (resource === 'app-overview') {
      return activePath.endsWith(`/instances/${instanceId}`) || activePath === `/applications/${applicationId}`;
    }
    const activeResource = activePath.split('/').filter(Boolean).at(-1);
    return activeResource === resource || (resource === 'licenses' && activeResource === 'activations');
  }
</script>

<aside class="sticky top-0 flex h-screen w-[236px] shrink-0 flex-col justify-between gap-4 border-e border-border/60 bg-background px-3 py-5 max-[900px]:hidden">
  <div class="flex min-h-0 flex-1 flex-col gap-4">
    <div class="flex items-center justify-between gap-2 px-2">
      <Link href="/" class="flex items-center gap-2.5 text-sm font-semibold text-foreground no-underline hover:no-underline">
        <span class="grid size-6 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground">M</span>
        <span>Mulverse</span>
      </Link>
      {#if showCreate}
        <Button variant="ghost" size="icon-xs" aria-label={m.dashboard_create()} title={m.dashboard_create()} onclick={onCreate}>
          <Plus size={15} />
        </Button>
      {/if}
    </div>

    {#if showSearch}
      <div role="search" class="flex h-8 items-center gap-2 rounded-md border border-border/70 bg-card px-2.5 text-muted-foreground focus-within:border-ring">
        <Search size={13} />
        <Input
          class="h-7 min-w-0 border-0 bg-transparent p-0 text-xs shadow-none outline-none focus-visible:ring-0"
          aria-label={m.dashboard_search_current_page()}
          placeholder={m.dashboard_search()}
          bind:value={searchQuery}
        />
      </div>
    {/if}

    {#if !applicationId}
      <nav class="flex flex-1 flex-col gap-5 overflow-y-auto" aria-label={m.dashboard_workspace()}>
        {#each workspaceGroups as group (group.label)}
          <div class="flex flex-col gap-0.5">
            <div class="px-2.5 pb-1 text-[11px] font-medium text-muted-foreground">{group.label}</div>
            {#each group.items as item (item.href)}
              {@const active = isActive(item.resource)}
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                class={`rounded-md px-2.5 py-1.5 text-[13px] no-underline transition-colors duration-[var(--duration-fast)] hover:no-underline ${active ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'}`}
              >
                {item.label}
              </Link>
            {/each}
          </div>
        {/each}
      </nav>
    {:else}
      <div class="flex flex-col gap-2">
        <Link href="/applications" class="inline-flex items-center gap-1.5 px-2 py-1 text-xs text-muted-foreground no-underline hover:text-foreground hover:no-underline">
          <ArrowLeft size={13} class="rtl:rotate-180" />
          <span>{m.dashboard_all_applications()}</span>
        </Link>
        {#if applicationOptions.length > 0 && onApplicationChange}
          <Select
            type="single"
            value={applicationId}
            items={applicationOptions}
            onValueChange={(value) => onApplicationChange(value ?? '')}
          >
            <SelectTrigger class="h-8 w-full truncate rounded-md border border-border/70 bg-card px-2.5 text-xs font-medium">
              <span class="truncate">{applicationName}</span>
            </SelectTrigger>
            <SelectContent>
              {#each applicationOptions as app (app.value)}
                <SelectItem value={app.value} label={app.label}>{app.label}</SelectItem>
              {/each}
            </SelectContent>
          </Select>
        {/if}
        {#if instanceOptions.length > 0 && onInstanceChange}
          <Select
            type="single"
            value={instanceId}
            items={instanceOptions}
            onValueChange={(value) => onInstanceChange(value ?? '')}
          >
            <SelectTrigger class="h-8 w-full truncate rounded-md border border-border/70 bg-card px-2.5 text-xs">
              <span class="truncate">
                {instanceOptions.find((i) => i.value === instanceId)?.label
                  ?? (instanceLoadError ? m.dashboard_could_not_load_application_instances() : m.dashboard_select_instance())}
              </span>
            </SelectTrigger>
            <SelectContent>
              {#each instanceOptions as inst (inst.value)}
                <SelectItem value={inst.value} label={inst.label}>{inst.label}</SelectItem>
              {/each}
            </SelectContent>
          </Select>
        {/if}
      </div>

      <nav class="flex flex-1 flex-col gap-0.5 overflow-y-auto" aria-label={applicationName}>
        {#each applicationItems as item (item.href)}
          {@const active = isApplicationItemActive(item.resource)}
          <Link
            href={item.href}
            aria-current={active ? 'page' : undefined}
            class={`rounded-md px-2.5 py-1.5 text-[13px] no-underline transition-colors duration-[var(--duration-fast)] hover:no-underline ${active ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'}`}
          >
            {item.label}
          </Link>
        {/each}
      </nav>
    {/if}
  </div>

  <!-- Sidebar User & Utility Footer -->
  <div class="flex flex-col gap-2 border-t border-border/60 pt-3">
    <div class="flex items-center justify-between gap-1 px-1">
      <Link href="/settings" class="flex min-w-0 items-center gap-2 rounded-md px-1.5 py-1 text-xs font-medium text-foreground no-underline hover:bg-muted/50 hover:no-underline">
        <span class="grid size-6 shrink-0 place-items-center rounded-full border border-border bg-muted text-[10px] font-semibold">
          {userName.slice(0, 1).toUpperCase()}
        </span>
        <span class="truncate">{userName}</span>
      </Link>
      <Button variant="ghost" size="icon-xs" aria-label={m.dashboard_sign_out()} title={m.dashboard_sign_out()} onclick={onLogout}>
        <LogOut size={14} />
      </Button>
    </div>
    <div class="flex items-center justify-between gap-1 px-1">
      <Button variant="ghost" size="icon-xs" aria-label={m.dashboard_sync_platform_data()} title={m.dashboard_sync_platform_data()} loading={syncing} onclick={onSync}>
        <RefreshCw size={13} />
      </Button>
      <Button variant="ghost" size="icon-xs" aria-label={darkTheme ? m.dashboard_switch_to_light() : m.dashboard_switch_to_dark()} onclick={onTheme}>
        {#if darkTheme}<Sun size={13} />{:else}<Moon size={13} />{/if}
      </Button>
      <Button variant="ghost" size="sm" class="h-6 px-2 text-[10px] font-semibold" onclick={onLocale}>
        <Languages size={12} />
        {locale === 'en' ? 'AR' : 'EN'}
      </Button>
    </div>
  </div>
</aside>

<!-- Compact mobile navigation (< 900px) -->
<div class="hidden border-b border-border/60 bg-background max-[900px]:block">
  <div class="flex h-12 items-center justify-between gap-2 px-4">
    <Link href="/" class="flex items-center gap-2 text-sm font-semibold text-foreground no-underline hover:no-underline">
      <span class="grid size-6 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground">M</span>
      <span>Mulverse</span>
    </Link>
    <div class="flex items-center gap-1">
      {#if showCreate}
        <Button size="sm" onclick={onCreate}><Plus size={14} />{m.dashboard_create()}</Button>
      {/if}
      <Button variant="ghost" size="icon-xs" onclick={onTheme}>
        {#if darkTheme}<Sun size={14} />{:else}<Moon size={14} />{/if}
      </Button>
      <Button variant="ghost" size="sm" class="px-2 text-[10px] font-semibold" onclick={onLocale}>
        {locale === 'en' ? 'AR' : 'EN'}
      </Button>
      <Button variant="ghost" size="icon-xs" aria-label={m.dashboard_sign_out()} onclick={onLogout}>
        <LogOut size={14} />
      </Button>
    </div>
  </div>
  <nav class="scrollbar-hidden flex h-10 items-stretch gap-4 overflow-x-auto px-4" aria-label={m.dashboard_workspace()}>
    {#each (applicationId ? applicationItems : workspaceGroups.flatMap((g) => g.items)) as item (item.href)}
      {@const active = applicationId ? isApplicationItemActive(item.resource) : isActive(item.resource)}
      <Link
        href={item.href}
        aria-current={active ? 'page' : undefined}
        class={`inline-flex shrink-0 items-center border-b-2 px-0.5 text-xs no-underline hover:no-underline ${active ? 'border-primary font-medium text-foreground' : 'border-transparent text-muted-foreground'}`}
      >
        {item.label}
      </Link>
    {/each}
  </nav>
</div>
