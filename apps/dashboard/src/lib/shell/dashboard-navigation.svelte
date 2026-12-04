<script lang="ts">
  import { goto } from '$app/navigation';
  import {
    ArrowLeft,
    Building2,
    ChevronsUpDown,
    GitCompareArrows,
    Languages,
    Layers,
    LogOut,
    Menu,
    Moon,
    Plus,
    RefreshCw,
    Scale,
    Search,
    Settings,
    Store,
    Sun,
    X,
  } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
  } from '@mulverse/ui/components/ui/dropdown-menu';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Link } from '@mulverse/ui/components/ui/link';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
  } from '@mulverse/ui/components/ui/select';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import MulverseBrand from '#lib/components/mulverse-brand.svelte';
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

  let mobileDrawerOpen = $state(false);

  $effect(() => {
    activePath;
    mobileDrawerOpen = false;
  });

  function tr(fn: () => string): string {
    void locale;
    return fn();
  }

  type NavItem = {
    href: string;
    label: string;
    resource: string;
    icon?: typeof Building2;
  };

  const workspaceGroups = $derived.by<{ label: string; isCommerce?: boolean; items: NavItem[] }[]>(() => {
    void locale;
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
        label: m.dashboard_commerce_console(),
        isCommerce: true,
        items: [
          { href: '/commerce', label: m.dashboard_commerce_suppliers(), resource: 'commerce', icon: Building2 },
          { href: '/commerce/compare', label: m.dashboard_commerce_compare(), resource: 'commerce-compare', icon: GitCompareArrows },
          { href: '/commerce/catalog', label: m.dashboard_commerce_catalog(), resource: 'commerce-catalog', icon: Layers },
          { href: '/commerce/pricing', label: m.dashboard_commerce_pricing(), resource: 'commerce-pricing', icon: Scale },
          { href: '/commerce/publish', label: m.dashboard_commerce_publish(), resource: 'commerce-publish', icon: Store },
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
    void locale;
    const appPath = `/applications/${encodeURIComponent(applicationId)}`;
    const base = instanceId ? `${appPath}/instances/${encodeURIComponent(instanceId)}` : appPath;
    return [
      { href: base, label: m.dashboard_overview(), resource: 'app-overview' },
      { href: `${base}/customers`, label: m.dashboard_customers(), resource: 'customers' },
      { href: `${appPath}/editions`, label: m.dashboard_editions(), resource: 'editions' },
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
    const resolved = resolveDashboardResource(activePath, applicationId);
    if (resource === 'commerce' && resolved === 'commerce-supplier') return true;
    return resolved === resource;
  }

  function isApplicationItemActive(resource: string): boolean {
    if (resource === 'app-overview') {
      return activePath.endsWith(`/instances/${instanceId}`) || activePath === `/applications/${applicationId}`;
    }
    const activeResource = activePath.split('/').filter(Boolean).at(-1);
    return activeResource === resource || (resource === 'licenses' && activeResource === 'activations');
  }
</script>

{#snippet navigationContent()}
  {#if showSearch}
    <div role="search" class="dash-glass-pill flex h-8 shrink-0 items-center gap-2 rounded-xl px-2.5 text-muted-foreground focus-within:border-foreground/30">
      <Search size={13} aria-hidden="true" />
      <Input
        class="h-7 min-w-0 border-0 bg-transparent p-0 text-xs shadow-none outline-none focus-visible:ring-0"
        aria-label={tr(m.dashboard_search_current_page)}
        placeholder={tr(m.dashboard_search)}
        bind:value={searchQuery}
      />
    </div>
  {/if}

  {#if !applicationId}
    <nav class="scrollbar-none flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto" aria-label={tr(m.dashboard_workspace)}>
      {#each workspaceGroups as group (group.label)}
        <div class={`flex flex-col gap-0.5 ${group.isCommerce ? 'rounded-xl border border-[var(--dash-hairline)] bg-foreground/[0.025] p-1.5' : ''}`}>
          <div class="px-2.5 py-1 text-[10.5px] font-semibold tracking-wider text-muted-foreground/85 uppercase">
            {group.label}
          </div>
          {#each group.items as item (item.href)}
            {@const active = isActive(item.resource)}
            {@const Icon = item.icon}
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              onclick={() => {
                mobileDrawerOpen = false;
              }}
              class={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[13px] no-underline transition-all duration-150 hover:no-underline ${
                active
                  ? 'bg-foreground font-medium text-background shadow-xs'
                  : 'text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground'
              }`}
            >
              {#if Icon}
                <Icon size={13.5} class="shrink-0" aria-hidden="true" />
              {/if}
              <span class="truncate">{item.label}</span>
            </Link>
          {/each}
        </div>
      {/each}
    </nav>
  {:else}
    <div class="flex flex-col gap-2">
      <Link href="/applications" class="inline-flex items-center gap-1.5 px-2 py-1 text-xs text-muted-foreground no-underline hover:text-foreground hover:no-underline">
        <ArrowLeft size={13} class="rtl:rotate-180" aria-hidden="true" />
        <span>{tr(m.dashboard_all_applications)}</span>
      </Link>
      {#if applicationOptions.length > 0 && onApplicationChange}
        <Select
          type="single"
          value={applicationId}
          items={applicationOptions}
          onValueChange={(value) => onApplicationChange(value ?? '')}
        >
          <SelectTrigger aria-label={applicationName} class="h-8 w-full truncate rounded-md border border-border/70 bg-card px-2.5 text-xs font-medium">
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
          <SelectTrigger aria-label={tr(m.dashboard_select_instance)} class="h-8 w-full truncate rounded-md border border-border/70 bg-card px-2.5 text-xs">
            <span class="truncate">
              {instanceOptions.find((i) => i.value === instanceId)?.label
                ?? (instanceLoadError ? tr(m.dashboard_could_not_load_application_instances) : tr(m.dashboard_select_instance))}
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

    <nav class="scrollbar-none flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto" aria-label={applicationName}>
      {#each applicationItems as item (item.href)}
        {@const active = isApplicationItemActive(item.resource)}
        <Link
          href={item.href}
          aria-current={active ? 'page' : undefined}
          onclick={() => {
            mobileDrawerOpen = false;
          }}
          class={`rounded-xl px-2.5 py-1.5 text-[13px] no-underline transition-all duration-150 hover:no-underline ${active ? 'bg-foreground font-medium text-background shadow-xs' : 'text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground'}`}
        >
          {item.label}
        </Link>
      {/each}
    </nav>
  {/if}
{/snippet}

<!-- Desktop Sidebar (>= 1024px) -->
<aside class="dash-glass-panel sticky top-3 my-3 ms-3 hidden h-[calc(100dvh-1.5rem)] w-[240px] shrink-0 flex-col justify-between gap-3 rounded-2xl px-3 py-4 lg:flex xl:w-[252px]">
  <div class="flex min-h-0 flex-1 flex-col gap-4">
    <div class="flex items-center justify-between gap-2 px-2">
      <Link href="/" class="flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground no-underline hover:no-underline">
        <MulverseBrand variant="horizontal" size="sm" priority />
      </Link>
      {#if showCreate}
        <Button variant="ghost" size="icon-xs" class="dash-glass-pill rounded-full" aria-label={tr(m.dashboard_create)} title={tr(m.dashboard_create)} onclick={onCreate}>
          <Plus size={14} />
        </Button>
      {/if}
    </div>

    {@render navigationContent()}
  </div>

  <!-- Sidebar User Menu Footer -->
  <div class="border-t border-[var(--dash-hairline)] pt-2.5">
    <DropdownMenu>
      <DropdownMenuTrigger class="flex w-full items-center justify-between gap-2 rounded-xl px-2 py-2 text-start text-xs font-medium text-foreground transition-colors hover:bg-foreground/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span class="flex min-w-0 items-center gap-2.5">
          <span class="grid size-7 shrink-0 place-items-center rounded-full border border-[var(--dash-hairline-strong)] bg-foreground text-[11px] font-semibold text-background">
            {userName.slice(0, 1).toUpperCase()}
          </span>
          <span class="truncate font-medium">{userName}</span>
        </span>
        <ChevronsUpDown size={14} class="shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" class="w-56">
        <DropdownMenuLabel class="flex items-center gap-2.5 px-2 py-2">
          <span class="grid size-7 shrink-0 place-items-center rounded-full border border-border bg-primary/10 text-[11px] font-semibold text-primary">
            {userName.slice(0, 1).toUpperCase()}
          </span>
          <div class="min-w-0 flex-1">
            <p class="m-0 truncate text-xs font-semibold text-foreground">{userName}</p>
            <p class="m-0 truncate text-[11px] font-normal text-muted-foreground">{tr(m.dashboard_workspace)}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void goto('/settings')}>
          <Settings size={14} />
          <span>{tr(m.dashboard_settings)}</span>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onTheme}>
          {#if darkTheme}<Sun size={14} />{:else}<Moon size={14} />{/if}
          <span>{darkTheme ? tr(m.dashboard_switch_to_light) : tr(m.dashboard_switch_to_dark)}</span>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onLocale}>
          <Languages size={14} />
          <span>{locale === 'en' ? 'العربية (AR)' : 'English (EN)'}</span>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={syncing} onSelect={onSync}>
          <RefreshCw size={14} class={syncing ? 'animate-spin' : ''} />
          <span>{tr(m.dashboard_sync_platform_data)}</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onLogout}>
          <LogOut size={14} />
          <span>{tr(m.dashboard_sign_out)}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
</aside>

<!-- Mobile & Tablet Header (< 1024px) with Accessible Navigation Drawer (no horizontal link scrolling) -->
<header class="dash-glass-panel sticky top-0 z-30 flex h-13 w-full items-center justify-between gap-2 rounded-none border-x-0 border-t-0 px-3 sm:px-4 lg:hidden">
  <div class="flex min-w-0 items-center gap-2">
    <Button
      variant="ghost"
      size="icon-sm"
      class="dash-glass-pill shrink-0 rounded-xl"
      aria-label={tr(m.nav_open_menu)}
      title={tr(m.nav_open_menu)}
      onclick={() => {
        mobileDrawerOpen = true;
      }}
    >
      <Menu size={16} />
    </Button>

    <Link href="/" class="flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground no-underline hover:no-underline">
      <MulverseBrand variant="horizontal" size="sm" priority compactMobile />
    </Link>
  </div>

  <div class="flex shrink-0 items-center gap-1.5">
    {#if showCreate}
      <Button size="xs" variant="default" class="rounded-xl" onclick={onCreate}>
        <Plus size={13} />
        <span class="hidden sm:inline">{tr(m.dashboard_create)}</span>
      </Button>
    {/if}

    <button
      type="button"
      class="dash-glass-pill inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium text-foreground"
      onclick={onLocale}
      aria-label={locale === 'en' ? 'التبديل إلى العربية' : 'Switch to English'}
    >
      <Languages size={13} />
      <span>{locale === 'en' ? 'العربية' : 'EN'}</span>
    </button>

    <button
      type="button"
      class="dash-glass-pill inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-foreground"
      onclick={onTheme}
      aria-label={darkTheme ? tr(m.dashboard_switch_to_light) : tr(m.dashboard_switch_to_dark)}
      title={darkTheme ? tr(m.dashboard_switch_to_light) : tr(m.dashboard_switch_to_dark)}
    >
      {#if darkTheme}<Sun size={13.5} />{:else}<Moon size={13.5} />{/if}
    </button>

    <DropdownMenu>
      <DropdownMenuTrigger
        class="grid size-8 place-items-center rounded-full border border-[var(--dash-hairline-strong)] bg-foreground text-xs font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={userName}
      >
        {userName.slice(0, 1).toUpperCase()}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" class="w-56">
        <DropdownMenuLabel class="px-2 py-1.5 text-xs font-semibold">{userName}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void goto('/settings')}>
          <Settings size={14} />
          <span>{tr(m.dashboard_settings)}</span>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={syncing} onSelect={onSync}>
          <RefreshCw size={14} class={syncing ? 'animate-spin' : ''} />
          <span>{tr(m.dashboard_sync_platform_data)}</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onLogout}>
          <LogOut size={14} />
          <span>{tr(m.dashboard_sign_out)}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
</header>

<!-- Mobile Navigation Drawer -->
<Sheet bind:open={mobileDrawerOpen}>
  <SheetContent side="start" class="flex w-full max-w-[300px] flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="flex-row items-center justify-between border-b border-[var(--dash-hairline)] px-4 py-3.5">
      <div class="flex items-center gap-2">
        <SheetTitle class="sr-only">{tr(m.nav_menu)}</SheetTitle>
        <MulverseBrand variant="horizontal" size="sm" />
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={tr(m.nav_close_menu)}
        onclick={() => {
          mobileDrawerOpen = false;
        }}
      >
        <X size={15} />
      </Button>
    </SheetHeader>

    <div class="flex min-h-0 flex-1 flex-col gap-3 p-3">
      {@render navigationContent()}
    </div>
  </SheetContent>
</Sheet>
