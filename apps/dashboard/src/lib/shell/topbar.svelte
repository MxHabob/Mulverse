<script lang="ts">
  import { Languages, LogOut, Moon, Plus, RefreshCw, Search, Sun } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Link } from '@mulverse/ui/components/ui/link';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
  } from '@mulverse/ui/components/ui/select';
  import { m } from '#lib/paraglide/messages.js';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import type { ApplicationInstance, DashboardRecord } from '#lib/queries.js';

  type Props = {
    locale: DashboardLocale;
    applications: DashboardRecord[];
    applicationId: string;
    instances: ApplicationInstance[];
    instanceId: string;
    instanceLoadError?: boolean;
    rootPage?: boolean;
    showSearch?: boolean;
    userName?: string;
    showCreate?: boolean;
    darkTheme?: boolean;
    searchQuery?: string;
    syncing?: boolean;
    onSearch?: (value: string) => void;
    onCreate?: () => void;
    onApplicationChange?: (applicationId: string) => void;
    onInstanceChange?: (instanceId: string) => void;
    onSync?: () => void;
    onTheme?: () => void;
    onLocale?: () => void;
    onLogout?: () => void;
  };

  let {
    locale,
    applications,
    applicationId,
    instances,
    instanceId,
    instanceLoadError = false,
    rootPage = false,
    showSearch = true,
    userName = 'Account',
    showCreate = false,
    darkTheme = false,
    searchQuery = $bindable(''),
    syncing = false,
    onSearch = () => {},
    onCreate = () => {},
    onApplicationChange = () => {},
    onInstanceChange = () => {},
    onSync = () => {},
    onTheme = () => {},
    onLocale = () => {},
    onLogout = () => {},
  }: Props = $props();

  const labels = $derived.by(() => {
    locale;
    return {
      personalWorkspace: m.dashboard_personal_workspace(),
      home: m.dashboard_home(),
      selectApplication: m.dashboard_select_application(),
      selectInstance: m.dashboard_select_instance(),
      instancesError: m.dashboard_could_not_load_application_instances(),
      search: m.dashboard_search(),
      searchCurrentPage: m.dashboard_search_current_page(),
      create: m.dashboard_create(),
      sync: m.dashboard_sync_platform_data(),
      switchTheme: darkTheme ? m.dashboard_switch_to_light() : m.dashboard_switch_to_dark(),
      signOut: m.dashboard_sign_out(),
      language: m.nav_language_switch({
        language: locale === 'en' ? m.language_arabic() : m.language_english(),
      }),
    };
  });
  const applicationItems = $derived(applications.map((application) => ({
    label: String(application.name),
    value: String(application.id),
  })));
  const instanceItems = $derived(instances.map((instance) => ({
    label: instance.environment ? `${instance.environment} · ${instance.customerName}` : instance.customerName,
    value: instance.id,
  })));
  const selectedApplicationLabel = $derived(
    applicationItems.find((item) => item.value === applicationId)?.label ?? labels.selectApplication,
  );
  const selectedInstanceLabel = $derived(
    instanceItems.find((item) => item.value === instanceId)?.label
      ?? (instanceLoadError ? labels.instancesError : labels.selectInstance),
  );

</script>

<header class="relative flex min-h-[60px] items-center justify-between gap-4 border-b border-border bg-background/95 px-6 backdrop-blur-md max-[1100px]:px-[18px] max-[811px]:min-h-[56px] max-[811px]:gap-2 max-[811px]:px-4">
  <div class="flex min-w-0 items-center gap-3 max-[811px]:gap-2">
    <Link class="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground hover:no-underline" href="/" variant="secondary" aria-label={labels.home}>M</Link>
    {#if rootPage}
      <strong class="truncate text-sm font-medium text-foreground max-[480px]:hidden">{labels.personalWorkspace}</strong>
    {:else}
      <div class="flex min-w-0 items-center gap-2 max-[811px]:gap-1">
        <Select
          type="single"
          value={applicationId}
          items={applicationItems}
          onValueChange={(value) => onApplicationChange(value ?? '')}
        >
          <SelectTrigger
            class="h-8 min-w-0 max-w-[190px] truncate rounded-md border border-border bg-card py-1 ps-2.5 pe-2 text-xs font-medium text-foreground max-[811px]:max-w-[120px] max-[420px]:max-w-[90px]"
            aria-label={labels.selectApplication}
          >
            <span class="truncate">{selectedApplicationLabel}</span>
          </SelectTrigger>
          <SelectContent>
            {#each applications as application (String(application.id))}
              <SelectItem value={String(application.id)} label={String(application.name)}>
                {String(application.name)}
              </SelectItem>
            {/each}
          </SelectContent>
        </Select>
        <span class="text-muted-foreground">/</span>
        <Select
          type="single"
          value={instanceId || undefined}
          items={instanceItems}
          onValueChange={(value) => onInstanceChange(value ?? '')}
        >
          <SelectTrigger
            class="h-8 min-w-0 max-w-[210px] truncate rounded-md border border-border bg-card py-1 ps-2.5 pe-2 text-xs text-foreground max-[811px]:max-w-[140px] max-[420px]:max-w-[105px]"
            aria-label={labels.selectInstance}
            aria-invalid={instanceLoadError}
            disabled={instances.length === 0 || instanceLoadError}
          >
            <span class="truncate">{selectedInstanceLabel}</span>
          </SelectTrigger>
          <SelectContent>
            {#each instances as instance (instance.id)}
              <SelectItem
                value={instance.id}
                label={instance.environment ? `${instance.environment} · ${instance.customerName}` : instance.customerName}
              >
                {instance.environment ? `${instance.environment} · ${instance.customerName}` : instance.customerName}
              </SelectItem>
            {/each}
          </SelectContent>
        </Select>
      </div>
    {/if}
  </div>
  <div class="flex shrink-0 items-center gap-1.5 max-[760px]:gap-0.5">
    {#if showSearch}
      <div role="search" class="group/search flex h-[31px] items-center gap-[7px] rounded-md border border-border bg-card px-2 text-muted-foreground focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/15 max-[760px]:w-8 max-[760px]:justify-center max-[760px]:border-transparent max-[760px]:bg-transparent max-[760px]:p-0 max-[760px]:focus-within:absolute max-[760px]:focus-within:end-[145px] max-[760px]:focus-within:z-10 max-[760px]:focus-within:w-[min(220px,55vw)] max-[760px]:focus-within:border-ring max-[760px]:focus-within:bg-card max-[760px]:focus-within:px-2">
        <Search size={15} />
        <Input
          class="h-7 w-[150px] min-w-0 border-0 bg-transparent p-0 text-[11px] shadow-none outline-none focus-visible:ring-0 max-[760px]:hidden max-[760px]:w-full max-[760px]:group-focus-within/search:block"
          aria-label={labels.searchCurrentPage}
          placeholder={labels.search}
          bind:value={searchQuery}
          oninput={(event) => onSearch(event.currentTarget.value)}
        />
        <kbd class="shrink-0 rounded border border-border bg-background px-1 py-px font-sans text-[9px] max-[760px]:hidden">⌘ K</kbd>
      </div>
    {/if}
    {#if showCreate}<Button variant="default" size="sm" onclick={onCreate}><Plus size={15} />{labels.create}</Button>{/if}
    <Button variant="ghost" size="icon" aria-label={labels.sync} title={labels.sync} loading={syncing} onclick={onSync}>
      <RefreshCw size={16} />
    </Button>
    <Button class="max-[811px]:size-8" variant="ghost" size="icon" aria-label={labels.switchTheme} title={labels.switchTheme} onclick={onTheme}>
      {#if darkTheme}<Sun size={16} />{:else}<Moon size={16} />{/if}
    </Button>
    <Button class="gap-[5px] text-[10px] font-semibold" variant="ghost" size="sm" aria-label={labels.language} title={labels.language} onclick={onLocale}>
      <Languages size={15} />{locale === 'en' ? 'AR' : 'EN'}
    </Button>
    <div class="mx-[5px] h-[22px] border-s border-border max-[760px]:hidden"></div>
    <div class="flex items-center gap-[7px] px-[3px] text-[11px] font-medium"><span class="grid size-[25px] place-items-center rounded-full border border-border bg-muted text-[10px] font-semibold">{userName.slice(0, 1).toUpperCase()}</span><span class="max-[760px]:hidden">{userName}</span></div>
    <Button variant="ghost" size="icon" aria-label={labels.signOut} title={labels.signOut} onclick={onLogout}><LogOut size={16} /></Button>
  </div>
</header>
