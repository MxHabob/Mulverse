<script lang="ts">
import { goto } from "$app/navigation";
import {
  Building2,
  ChevronsUpDown,
  GitCompareArrows,
  Languages,
  Layers,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Scale,
  Settings,
  Sparkles,
  Store,
  Sun,
  X,
} from "@lucide/svelte";
import { Button } from "@mulverse/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@mulverse/ui/components/ui/dropdown-menu";
import { Link } from "@mulverse/ui/components/ui/link";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@mulverse/ui/components/ui/sheet";
import MulverseBrand from "#lib/components/mulverse-brand.svelte";
import type { DashboardLocale } from "#lib/core/dashboard-context.js";
import { m } from "#lib/paraglide/messages.js";
import { resolveCommerceResource, type CommerceResource } from "#lib/routes.js";

type Props = {
  activePath: string;
  locale: DashboardLocale;
  userName: string;
  syncing: boolean;
  darkTheme: boolean;
  onSync: () => void;
  onTheme: () => void;
  onLocale: () => void;
  onLogout: () => void;
};

let {
  activePath,
  locale,
  userName,
  syncing,
  darkTheme,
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
  resource: CommerceResource;
  icon: typeof Building2;
};

const navGroups = $derived.by<
  { label: string; highlight?: boolean; items: NavItem[] }[]
>(() => {
  void locale;
  return [
    {
      label: m.dashboard_commerce_console(),
      highlight: true,
      items: [
        {
          href: "/",
          label: m.dashboard_commerce_suppliers(),
          resource: "commerce",
          icon: Building2,
        },
        {
          href: "/offers",
          label: locale === "ar" ? "العروض والحملات" : "Offers & Deals",
          resource: "commerce-offers",
          icon: Sparkles,
        },
        {
          href: "/compare",
          label: m.dashboard_commerce_compare(),
          resource: "commerce-compare",
          icon: GitCompareArrows,
        },
        {
          href: "/catalog",
          label: m.dashboard_commerce_catalog(),
          resource: "commerce-catalog",
          icon: Layers,
        },
        {
          href: "/pricing",
          label: m.dashboard_commerce_pricing(),
          resource: "commerce-pricing",
          icon: Scale,
        },
        {
          href: "/publish",
          label: m.dashboard_commerce_publish(),
          resource: "commerce-publish",
          icon: Store,
        },
      ],
    },
    {
      label: m.dashboard_account(),
      items: [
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

function isActive(resource: CommerceResource): boolean {
  const resolved = resolveCommerceResource(activePath);
  if (resource === "commerce" && resolved === "commerce-supplier") return true;
  return resolved === resource;
}
</script>

{#snippet navigationContent()}
  <nav class="scrollbar-none flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto" aria-label={tr(m.dashboard_commerce_console)}>
    {#each navGroups as group (group.label)}
      <div class={`flex flex-col gap-0.5 ${group.highlight ? 'rounded-xl border border-[var(--dash-hairline)] bg-foreground/[0.025] p-1.5' : ''}`}>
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
            <Icon size={13.5} class="shrink-0" aria-hidden="true" />
            <span class="truncate">{item.label}</span>
          </Link>
        {/each}
      </div>
    {/each}
  </nav>
{/snippet}

<!-- Desktop Persistent Sidebar -->
<aside class="dash-glass-panel sticky top-3 m-3 hidden h-[calc(100vh-1.5rem)] w-[228px] shrink-0 flex-col gap-3 rounded-2xl p-3 lg:flex">
  <Link href="/" class="flex items-center gap-2.5 px-1.5 py-1 text-foreground no-underline hover:no-underline">
    <MulverseBrand variant="horizontal" size="sm" priority label={tr(m.dashboard_application_name)} />
  </Link>

  <div class="flex min-h-0 flex-1 flex-col gap-3">
    {@render navigationContent()}
  </div>

  <div class="border-t border-[var(--dash-hairline)] pt-2.5">
    <DropdownMenu>
      <DropdownMenuTrigger class="dash-glass-pill flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-start text-xs text-foreground">
        <span class="grid size-6 shrink-0 place-items-center rounded-full bg-foreground text-[11px] font-semibold text-background">
          {userName.slice(0, 1).toUpperCase()}
        </span>
        <span class="min-w-0 flex-1 truncate font-medium">{userName}</span>
        <ChevronsUpDown size={13} class="shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" class="w-56">
        <DropdownMenuLabel class="px-2 py-1.5 text-xs font-semibold">{userName}</DropdownMenuLabel>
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

<!-- Mobile & Tablet Header (< 1024px) -->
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
      <MulverseBrand variant="horizontal" size="sm" priority compactMobile label={tr(m.dashboard_application_name)} />
    </Link>
  </div>

  <div class="flex shrink-0 items-center gap-1.5">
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
        <MulverseBrand variant="horizontal" size="sm" label={tr(m.dashboard_application_name)} />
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
