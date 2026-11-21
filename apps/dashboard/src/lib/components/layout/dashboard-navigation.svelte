<script lang="ts">
  import { m } from '#lib/paraglide/messages.js';
  import type { DashboardLocale } from '#lib/dashboard-context.js';

  type Props = {
    activePath: string;
    applicationId: string;
    applicationName: string;
    locale: DashboardLocale;
  };

  let { activePath, applicationId, applicationName, locale }: Props = $props();

  const isRootPage = $derived(activePath === '/');
  const workspaceItems = $derived.by(() => {
    locale;
    return [
      { href: '/', label: m.dashboard_applications_title() },
      { href: '/customers', label: m.dashboard_customers() },
      { href: '/departments', label: m.dashboard_departments() },
      { href: '/employees', label: m.dashboard_employees() },
      { href: '/users', label: m.dashboard_platform_users() },
      { href: '/audit', label: m.dashboard_audit_log() },
      { href: '/settings', label: m.dashboard_settings() },
    ];
  });
  const rootItems = $derived.by(() => {
    locale;
    return [
      { href: '/', label: m.dashboard_applications_title() },
      { href: '/users', label: m.dashboard_team_tab() },
      { href: '/settings', label: m.dashboard_settings() },
    ];
  });
  const applicationItems = $derived.by(() => {
    locale;
    const base = `/applications/${encodeURIComponent(applicationId)}`;
    return [
      { href: base, label: m.dashboard_overview() },
      { href: `${base}/customers`, label: m.dashboard_customers() },
      { href: `${base}/plans`, label: m.dashboard_plans() },
      { href: `${base}/licenses`, label: m.dashboard_licenses() },
      { href: `${base}/keys`, label: m.dashboard_application_keys() },
      { href: `${base}/releases`, label: m.dashboard_releases() },
      { href: `${base}/trials`, label: m.dashboard_trials() },
    ];
  });

  function isActive(href: string): boolean {
    if (href === '/') return activePath === '/' || activePath.startsWith('/applications/');
    return activePath === href || activePath.startsWith(`${href}/`);
  }
</script>

<nav
  class="border-b border-border bg-card"
  aria-label={isRootPage ? m.dashboard_workspace() : m.dashboard_platform_management()}
>
  <div class="mx-auto flex h-11 max-w-[1300px] items-stretch gap-6 overflow-x-auto px-6 max-[811px]:gap-5 max-[811px]:px-4">
    {#each isRootPage ? rootItems : workspaceItems as item (item.href)}
      {@const active = isActive(item.href)}
      <a
        href={item.href}
        aria-current={active ? 'page' : undefined}
        class={`inline-flex shrink-0 items-center border-b-2 px-0.5 text-xs ${active ? 'border-primary font-medium text-foreground' : 'border-transparent text-muted-foreground'}`}
      >
        {item.label}
      </a>
    {/each}
  </div>
</nav>

{#if applicationId}
  <nav class="border-b border-border bg-background" aria-label={`${m.dashboard_application()}: ${applicationName}`}>
    <div class="mx-auto flex h-10 max-w-[1300px] items-stretch gap-5 overflow-x-auto px-6 max-[811px]:gap-4 max-[811px]:px-4">
      {#each applicationItems as item (item.href)}
        {@const active = activePath === item.href}
        <a
          href={item.href}
          aria-current={active ? 'page' : undefined}
          class={`inline-flex shrink-0 items-center border-b-2 px-0.5 text-[11px] ${active ? 'border-foreground font-medium text-foreground' : 'border-transparent text-muted-foreground'}`}
        >
          {item.label}
        </a>
      {/each}
    </div>
  </nav>
{/if}
