<script lang="ts">
  import { Link } from '@mulverse/ui/components/ui/link';
  import { m } from '#lib/paraglide/messages.js';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import { resolveDashboardResource } from '#lib/routes.js';

  type Props = {
    activePath: string;
    applicationId: string;
    instanceId: string;
    applicationName: string;
    locale: DashboardLocale;
  };

  let { activePath, applicationId, instanceId, applicationName, locale }: Props = $props();

  const rootItems = $derived.by(() => {
    locale;
    return [
      { href: '/', label: m.dashboard_applications_title(), resource: 'applications' },
      { href: '/customers', label: m.dashboard_customers(), resource: 'customers' },
      { href: '/departments', label: m.dashboard_departments(), resource: 'departments' },
      { href: '/employees', label: m.dashboard_employees(), resource: 'employees' },
      { href: '/users', label: m.dashboard_team_tab(), resource: 'users' },
      { href: '/audit', label: m.dashboard_audit_log(), resource: 'audit' },
      { href: '/settings', label: m.dashboard_settings(), resource: 'settings' },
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

  function isActive(resource: string): boolean {
    if (resource === 'applications') return activePath === '/' || activePath === '/applications';
    return resolveDashboardResource(activePath, applicationId) === resource;
  }

  function isApplicationItemActive(resource: string): boolean {
    if (resource === 'app-overview') return activePath.endsWith(`/instances/${instanceId}`) || activePath === `/applications/${applicationId}`;
    const activeResource = activePath.split('/').filter(Boolean).at(-1);
    return activeResource === resource || (resource === 'licenses' && activeResource === 'activations');
  }
</script>

{#if !applicationId}
  <nav class="border-b border-border bg-card" aria-label={m.dashboard_workspace()}>
  <div class="scrollbar-hidden mx-auto flex h-11 max-w-[1300px] items-stretch gap-6 overflow-x-auto px-6 max-[811px]:gap-5 max-[811px]:px-4">
    {#each rootItems as item (item.href)}
      {@const active = isActive(item.resource)}
      <Link
        href={item.href}
        aria-current={active ? 'page' : undefined}
        variant={active ? 'secondary' : 'muted'}
        class={`inline-flex shrink-0 items-center border-b-2 px-0.5 text-xs no-underline hover:no-underline ${active ? 'border-primary font-medium text-foreground' : 'border-transparent text-muted-foreground'}`}
      >
        {item.label}
      </Link>
    {/each}
  </div>
</nav>
{:else if applicationId}
  <nav class="border-b border-border bg-card" aria-label={`${m.dashboard_application()}: ${applicationName}`}>
    <div class="scrollbar-hidden mx-auto flex h-10 max-w-[1300px] items-stretch gap-5 overflow-x-auto px-6 max-[811px]:gap-4 max-[811px]:px-4">
      {#each applicationItems as item (item.href)}
        {@const active = isApplicationItemActive(item.resource)}
        <Link
          href={item.href}
          aria-current={active ? 'page' : undefined}
          variant={active ? 'secondary' : 'muted'}
          class={`inline-flex shrink-0 items-center border-b-2 px-0.5 text-[11px] no-underline hover:no-underline ${active ? 'border-foreground font-medium text-foreground' : 'border-transparent text-muted-foreground'}`}
        >
          {item.label}
        </Link>
      {/each}
    </div>
  </nav>
{/if}
