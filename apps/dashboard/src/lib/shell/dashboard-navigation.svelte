<script lang="ts">
import {
  Activity,
  AppWindow,
  ArrowLeft,
  Briefcase,
  Building2,
  Clock,
  FileText,
  History,
  Image,
  Inbox,
  KeyRound,
  LayoutDashboard,
  PenTool,
  Rocket,
  Server,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
} from "@lucide/svelte";
import { Link } from "@mulverse/ui/components/ui/link";
import type { DashboardLocale } from "#lib/core/dashboard-context.js";
import { m } from "#lib/paraglide/messages.js";
import { resolveDashboardResource } from "#lib/routes.js";

type Props = {
  activePath: string;
  applicationId: string;
  instanceId: string;
  applicationName: string;
  locale: DashboardLocale;
};

let { activePath, applicationId, instanceId, applicationName, locale }: Props =
  $props();

const workspaceGroups = $derived.by(() => {
  locale;
  return [
    {
      label: m.dashboard_workspace(),
      items: [
        {
          href: "/",
          label: m.dashboard_overview(),
          resource: "overview",
          icon: LayoutDashboard,
        },
        {
          href: "/applications",
          label: m.dashboard_applications_title(),
          resource: "applications",
          icon: AppWindow,
        },
        {
          href: "/customers",
          label: m.dashboard_customers(),
          resource: "customers",
          icon: Users,
        },
        {
          href: "/fleet",
          label: m.dashboard_fleet_nav(),
          resource: "fleet",
          icon: Server,
        },
        {
          href: "/deployments",
          label: m.dashboard_deployments(),
          resource: "deployments",
          icon: Rocket,
        },
        {
          href: "/integrations",
          label: m.dashboard_service_keys(),
          resource: "integrations",
          icon: KeyRound,
        },
      ],
    },
    {
      label: m.dashboard_nav_media_corporate(),
      items: [
        {
          href: "/editor",
          label: m.dashboard_nav_editor(),
          resource: "editor",
          icon: PenTool,
        },
        {
          href: "/editorial",
          label: m.dashboard_nav_editorial_studio(),
          resource: "editorial",
          icon: FileText,
        },
        {
          href: "/media-library",
          label: m.dashboard_nav_media_library(),
          resource: "media-library",
          icon: Image,
        },
      ],
    },
    {
      label: m.dashboard_company_teams(),
      items: [
        {
          href: "/departments",
          label: m.dashboard_departments(),
          resource: "departments",
          icon: Building2,
        },
        {
          href: "/employees",
          label: m.dashboard_employees(),
          resource: "employees",
          icon: UserCheck,
        },
        {
          href: "/roles",
          label: m.dashboard_company_roles(),
          resource: "roles",
          icon: ShieldCheck,
        },
        {
          href: "/users",
          label: m.dashboard_team_tab(),
          resource: "users",
          icon: Users,
        },
        {
          href: "/trials",
          label: m.dashboard_trials(),
          resource: "trials",
          icon: Clock,
        },
        {
          href: "/careers",
          label: m.dashboard_nav_careers(),
          resource: "careers",
          icon: Briefcase,
        },
        {
          href: "/inquiries",
          label: m.dashboard_nav_inquiries(),
          resource: "inquiries",
          icon: Inbox,
        },
        {
          href: "/audit",
          label: m.dashboard_audit_log(),
          resource: "audit",
          icon: History,
        },
        {
          href: "/settings",
          label: m.dashboard_settings(),
          resource: "settings",
          icon: Settings,
        },
      ],
    },
  ];
});

const applicationItems = $derived.by(() => {
  locale;
  const appPath = `/applications/${encodeURIComponent(applicationId)}`;
  const base = instanceId
    ? `${appPath}/instances/${encodeURIComponent(instanceId)}`
    : appPath;
  return [
    { href: base, label: m.dashboard_overview(), resource: "app-overview" },
    {
      href: `${base}/customers`,
      label: m.dashboard_customers(),
      resource: "customers",
    },
    {
      href: `${appPath}/editions`,
      label: m.dashboard_editions(),
      resource: "editions",
    },
    { href: `${appPath}/plans`, label: m.dashboard_plans(), resource: "plans" },
    {
      href: `${appPath}/entitlements`,
      label: m.dashboard_plan_entitlements(),
      resource: "entitlements",
    },
    {
      href: `${appPath}/limits`,
      label: m.dashboard_plan_limits(),
      resource: "limits",
    },
    {
      href: `${base}/licenses`,
      label: m.dashboard_licenses(),
      resource: "licenses",
    },
    {
      href: `${base}/keys`,
      label: m.dashboard_application_keys(),
      resource: "keys",
    },
    {
      href: `${appPath}/releases`,
      label: m.dashboard_releases(),
      resource: "releases",
    },
    { href: `${base}/trials`, label: m.dashboard_trials(), resource: "trials" },
  ];
});

function isActive(resource: string): boolean {
  if (resource === "overview")
    return activePath === "/" || activePath === "/overview";
  if (resource === "applications") return activePath === "/applications";
  return resolveDashboardResource(activePath, applicationId) === resource;
}

function isApplicationItemActive(resource: string): boolean {
  if (resource === "app-overview") {
    return (
      activePath.endsWith(`/instances/${instanceId}`) ||
      activePath === `/applications/${applicationId}`
    );
  }
  const activeResource = activePath.split("/").filter(Boolean).at(-1);
  return (
    activeResource === resource ||
    (resource === "licenses" && activeResource === "activations")
  );
}
</script>

<aside class="sticky top-14 flex h-[calc(100vh-3.5rem)] w-[240px] shrink-0 flex-col gap-3 bg-background px-3 py-4 max-[900px]:hidden">
  <div class="flex min-h-0 flex-1 flex-col gap-3">
    {#if !applicationId}
      <nav class="flex flex-1 flex-col gap-5 overflow-y-auto scrollbar-none" aria-label={m.dashboard_workspace()}>
        {#each workspaceGroups as group (group.label)}
          <div class="flex flex-col gap-0.5">
            <div class="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">{group.label}</div>
            {#each group.items as item (item.href)}
              {@const active = isActive(item.resource)}
              {@const NavIcon = item.icon}
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                class={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] no-underline transition-colors duration-[var(--duration-fast)] hover:no-underline ${active ? 'bg-muted/70 font-medium text-foreground' : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground'}`}
              >
                <NavIcon size={15} class={active ? 'text-foreground' : 'text-muted-foreground/80'} />
                <span class="truncate">{item.label}</span>
              </Link>
            {/each}
          </div>
        {/each}
      </nav>
    {:else}
      <Link href="/applications" class="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs text-muted-foreground no-underline hover:text-foreground hover:no-underline">
        <ArrowLeft size={13} class="rtl:rotate-180" />
        <span>{m.dashboard_all_applications()}</span>
      </Link>

      <nav class="flex flex-1 flex-col gap-0.5 overflow-y-auto scrollbar-none" aria-label={applicationName}>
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
</aside>

<!-- Compact mobile navigation (< 900px) -->
<div class="hidden bg-background max-[900px]:block">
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
