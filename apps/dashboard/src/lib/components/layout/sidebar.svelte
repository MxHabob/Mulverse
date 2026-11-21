<script lang="ts">
  import {
    Activity,
    AppWindow,
    Building2,
    ChevronDown,
    CircleHelp,
    KeyRound,
    LayoutDashboard,
    Settings2,
    ShieldCheck,
    Users,
    X,
  } from '@lucide/svelte';
  import { m } from '#lib/paraglide/messages.js';
  import type { DashboardLocale } from '#lib/dashboard-context.js';

  type Props = {
    activePath: string;
    applicationId?: string;
    applicationName?: string;
    locale: DashboardLocale;
    open?: boolean;
    onClose?: () => void;
  };

  let {
    activePath,
    applicationId = '',
    applicationName = 'Application',
    locale,
    open = false,
    onClose = () => {},
  }: Props = $props();

  const productItems = $derived.by(() => {
    locale;
    return [
      { href: '/', label: m.dashboard_application_management(), icon: AppWindow },
      { href: '/customers', label: m.dashboard_customer_directory(), icon: Building2 },
    ];
  });
  const platformItems = $derived.by(() => {
    locale;
    return [
      { href: '/departments', label: m.dashboard_departments(), icon: Building2 },
      { href: '/employees', label: m.dashboard_employees(), icon: Users },
      { href: '/users', label: m.dashboard_platform_users(), icon: Users },
      { href: '/audit', label: m.dashboard_audit_log(), icon: Activity },
      { href: '/settings', label: m.dashboard_settings(), icon: Settings2 },
    ];
  });
  const appItems = $derived.by(() => {
    locale;
    return [
      { section: m.dashboard_overview(), suffix: '', icon: LayoutDashboard },
      { section: m.dashboard_customers(), suffix: '/customers', icon: Building2 },
      { section: m.dashboard_plans(), suffix: '/plans', icon: ShieldCheck },
      { section: m.dashboard_licenses(), suffix: '/licenses', icon: KeyRound },
      { section: m.dashboard_application_keys(), suffix: '/keys', icon: KeyRound },
      { section: m.dashboard_releases(), suffix: '/releases', icon: Activity },
      { section: m.dashboard_trials(), suffix: '/trials', icon: Users },
    ];
  });
  const labels = $derived.by(() => {
    locale;
    return {
      workspace: m.dashboard_workspace(),
      applicationManagement: m.dashboard_application_management(),
      application: m.dashboard_application(),
      platformManagement: m.dashboard_platform_management(),
      helpSupport: m.dashboard_help_support(),
      platformStatus: m.dashboard_platform_status(),
      operational: m.dashboard_operational(),
      closeNavigation: m.dashboard_close_navigation(),
      home: m.dashboard_home(),
    };
  });

  function isActive(href: string): boolean {
    return activePath === href || (href !== '/' && activePath.startsWith(`${href}/`));
  }
</script>

{#if open}
  <button class="fixed inset-0 z-[39] hidden border-0 bg-black/40 max-[760px]:block" aria-label={labels.closeNavigation} onclick={onClose}></button>
{/if}

<aside
  class={`fixed inset-y-0 start-0 z-40 flex w-[248px] flex-col gap-5 border-e border-border bg-card px-3 pt-[18px] pb-3 max-[760px]:transition-transform max-[760px]:duration-200 ${open ? 'max-[760px]:translate-x-0' : 'max-[760px]:-translate-x-full rtl:max-[760px]:translate-x-full'}`}
  aria-label={labels.workspace}
>
  <div class="flex h-7 items-center gap-2.5 px-1">
    <a class="inline-flex size-[27px] items-center justify-center rounded-md bg-primary text-[13px] font-bold text-primary-foreground" href="/" aria-label={labels.home}>M</a>
    <a class="text-sm font-semibold tracking-[-0.025em]" href="/">Mulverse</a>
    <button class="hidden rounded-md p-1 text-muted-foreground hover:bg-muted max-[760px]:inline-flex" aria-label={labels.closeNavigation} onclick={onClose}><X size={17} /></button>
  </div>

  <a class="flex min-h-[52px] items-center gap-2.5 rounded-md border border-border p-2 shadow-[var(--shadow-sm)] transition-colors hover:border-primary/40 hover:bg-background" href="/">
    <span class="grid size-[30px] place-items-center rounded-md border border-border bg-background text-[11px] font-bold">M</span>
    <span class="grid flex-1 gap-[3px]">
      <strong class="text-xs font-semibold">Mulverse</strong>
      <small class="text-[10px] text-muted-foreground">{labels.workspace}</small>
    </span>
    <ChevronDown size={15} class="text-muted-foreground" />
  </a>

  <div class="grid gap-[3px]">
    <span class="px-[9px] pb-[5px] text-[10px] font-semibold uppercase tracking-[0.065em] text-muted-foreground">{labels.applicationManagement}</span>
    {#each productItems as item}
      {@const Icon = item.icon}
      <a
        class={`flex min-h-[34px] items-center gap-2.5 rounded-md px-[9px] text-xs transition-colors ${isActive(item.href) ? 'bg-accent font-medium text-accent-foreground' : 'text-muted-foreground hover:bg-background hover:text-foreground'}`}
        href={item.href}
        onclick={onClose}
      >
        <Icon size={16} strokeWidth={1.8} class="shrink-0" />
        <span>{item.label}</span>
      </a>
    {/each}
  </div>

  {#if applicationId}
    <div class="grid gap-[3px] pt-1">
      <span class="px-[9px] pb-[5px] text-[10px] font-semibold uppercase tracking-[0.065em] text-muted-foreground">{labels.application}</span>
      <div class="my-1 flex items-center gap-2 px-[9px] py-1.5 text-[11px] font-semibold">
        <span class="grid size-[21px] place-items-center rounded bg-accent text-[10px] text-primary">{applicationName.slice(0, 1).toUpperCase()}</span>
        <span>{applicationName}</span>
      </div>
      {#each appItems as item}
        {@const Icon = item.icon}
        {@const href = `/applications/${encodeURIComponent(applicationId)}${item.suffix}`}
        {@const active = activePath === href || (item.suffix !== '' && activePath.startsWith(`${href}/`))}
        <a
          class={`flex min-h-[31px] items-center gap-2.5 rounded-md py-0 pr-[9px] pl-3 text-xs transition-colors ${active ? 'bg-accent font-medium text-accent-foreground' : 'text-muted-foreground hover:bg-background hover:text-foreground'}`}
          {href}
          onclick={onClose}
        >
          <Icon size={15} strokeWidth={1.8} class="shrink-0" />
          <span>{item.section}</span>
        </a>
      {/each}
    </div>
  {/if}

  <div class="grid gap-[3px]">
    <span class="px-[9px] pb-[5px] text-[10px] font-semibold uppercase tracking-[0.065em] text-muted-foreground">{labels.platformManagement}</span>
    {#each platformItems as item}
      {@const Icon = item.icon}
      <a
        class={`flex min-h-[34px] items-center gap-2.5 rounded-md px-[9px] text-xs transition-colors ${isActive(item.href) ? 'bg-accent font-medium text-accent-foreground' : 'text-muted-foreground hover:bg-background hover:text-foreground'}`}
        href={item.href}
        onclick={onClose}
      >
        <Icon size={16} strokeWidth={1.8} class="shrink-0" />
        <span>{item.label}</span>
      </a>
    {/each}
  </div>

  <div class="mt-auto grid gap-2">
    <a class="flex min-h-[34px] items-center gap-2.5 rounded-md px-[9px] text-xs text-muted-foreground transition-colors hover:bg-background hover:text-foreground" href="mailto:support@mulverse.com"><CircleHelp size={16} /><span>{labels.helpSupport}</span></a>
    <div class="flex items-center gap-[7px] border-t border-border px-[9px] pt-3 pb-px text-[10px] text-muted-foreground"><span class="inline-block size-[7px] rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgb(39_168_121_/_12%)]"></span> {labels.platformStatus} <span class="ms-auto text-[10px] text-foreground">{labels.operational}</span></div>
  </div>
</aside>
