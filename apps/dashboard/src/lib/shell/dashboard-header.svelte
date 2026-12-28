<script lang="ts">
import { goto } from "$app/navigation";
import {
  Languages,
  LogOut,
  Moon,
  RefreshCw,
  Search,
  Settings,
  Sun,
} from "@lucide/svelte";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@mulverse/ui/components/ui/dropdown-menu";
import { Input } from "@mulverse/ui/components/ui/input";
import { Link } from "@mulverse/ui/components/ui/link";
import { Logo } from "@mulverse/ui/components/ui/logo";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@mulverse/ui/components/ui/select";
import { m } from "#lib/paraglide/messages.js";
import type { ApplicationInstance, DashboardRecord } from "#lib/queries.js";

type Props = {
  applicationId: string;
  instanceId: string;
  applicationName: string;
  applications?: DashboardRecord[];
  instances?: ApplicationInstance[];
  instanceLoadError?: boolean;
  locale: "en" | "ar";
  userName: string;
  showSearch: boolean;
  searchQuery?: string;
  syncing: boolean;
  darkTheme: boolean;
  onApplicationChange?: (applicationId: string) => void;
  onInstanceChange?: (instanceId: string) => void;
  onSync: () => void;
  onTheme: () => void;
  onLocale: () => void;
  onLogout: () => void;
};

let {
  applicationId,
  instanceId,
  applicationName,
  applications = [],
  instances = [],
  instanceLoadError = false,
  locale,
  userName,
  showSearch,
  searchQuery = $bindable(""),
  syncing,
  darkTheme,
  onApplicationChange,
  onInstanceChange,
  onSync,
  onTheme,
  onLocale,
  onLogout,
}: Props = $props();

const applicationOptions = $derived(
  applications.map((app) => ({
    label: String(app.name),
    value: String(app.id),
  })),
);

const instanceOptions = $derived(
  instances.map((inst) => ({
    label: inst.environment
      ? `${inst.environment} · ${inst.customerName}`
      : inst.customerName,
    value: inst.id,
  })),
);
</script>

<header class="sticky top-0 z-30 flex h-14 w-full shrink-0 items-center justify-between gap-3 bg-background px-4 sm:px-6">
  <div class="flex min-w-0 items-center gap-2.5 sm:gap-3">
    <Link href="/" class="flex shrink-0 items-center gap-2 text-sm font-semibold text-foreground no-underline hover:no-underline">
      <Logo size="sm" class="h-6 w-auto" />
    </Link>

    {#if applicationOptions.length > 0 && onApplicationChange}
      <span class="text-border select-none">/</span>
      <Select
        type="single"
        value={applicationId}
        items={applicationOptions}
        onValueChange={(value) => onApplicationChange(value ?? "")}
      >
        <SelectTrigger class="h-8 max-w-[160px] truncate rounded-md border border-border/60 bg-card/60 px-2.5 text-xs font-medium sm:max-w-[200px]">
          <span class="truncate">
            {applicationId ? applicationName : m.dashboard_all_applications()}
          </span>
        </SelectTrigger>
        <SelectContent>
          {#each applicationOptions as app (app.value)}
            <SelectItem value={app.value} label={app.label}>{app.label}</SelectItem>
          {/each}
        </SelectContent>
      </Select>
    {/if}

    {#if applicationId && instanceOptions.length > 0 && onInstanceChange}
      <span class="text-border select-none max-[520px]:hidden">/</span>
      <Select
        type="single"
        value={instanceId}
        items={instanceOptions}
        onValueChange={(value) => onInstanceChange(value ?? "")}
      >
        <SelectTrigger class="h-8 max-w-[170px] truncate rounded-md border border-border/60 bg-card/60 px-2.5 text-xs max-[520px]:hidden sm:max-w-[220px]">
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

  <div class="flex shrink-0 items-center gap-2">
    {#if showSearch}
      <div role="search" class="flex h-8 w-32 items-center gap-2 rounded-lg border border-border/60 bg-card/50 px-2.5 text-muted-foreground focus-within:border-foreground/30 sm:w-56">
        <Search size={13} class="shrink-0" />
        <Input
          class="h-7 min-w-0 border-0 bg-transparent p-0 text-xs shadow-none outline-none focus-visible:ring-0"
          aria-label={m.dashboard_search_current_page()}
          placeholder={m.dashboard_search()}
          bind:value={searchQuery}
        />
      </div>
    {/if}

    <DropdownMenu>
      <DropdownMenuTrigger
        class="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-card/60 text-xs font-semibold text-foreground transition-colors hover:border-foreground/40 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={userName}
      >
        {userName.slice(0, 1).toUpperCase()}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={10}
        class="w-56 rounded-xl border-0 bg-popover p-1.5 shadow-xl"
      >
        <DropdownMenuLabel class="flex items-center gap-2.5 rounded-lg px-2.5 py-2">
          <span class="grid size-7 shrink-0 place-items-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
            {userName.slice(0, 1).toUpperCase()}
          </span>
          <div class="min-w-0 flex-1">
            <p class="m-0 truncate text-xs font-semibold text-foreground">{userName}</p>
            <p class="m-0 truncate text-[11px] font-normal text-muted-foreground">{m.dashboard_workspace()}</p>
          </div>
        </DropdownMenuLabel>
        <div class="mt-1 flex flex-col gap-0.5">
          <DropdownMenuItem class="rounded-lg px-2.5 py-2" onSelect={() => void goto("/settings")}>
            <Settings size={14} />
            <span>{m.dashboard_settings()}</span>
          </DropdownMenuItem>
          <DropdownMenuItem class="rounded-lg px-2.5 py-2" onSelect={onTheme}>
            {#if darkTheme}<Sun size={14} />{:else}<Moon size={14} />{/if}
            <span>{darkTheme ? m.dashboard_switch_to_light() : m.dashboard_switch_to_dark()}</span>
          </DropdownMenuItem>
          <DropdownMenuItem class="rounded-lg px-2.5 py-2" onSelect={onLocale}>
            <Languages size={14} />
            <span>{locale === "en" ? "العربية (AR)" : "English (EN)"}</span>
          </DropdownMenuItem>
          <DropdownMenuItem class="rounded-lg px-2.5 py-2" disabled={syncing} onSelect={onSync}>
            <RefreshCw size={14} class={syncing ? "animate-spin" : ""} />
            <span>{m.dashboard_sync_platform_data()}</span>
          </DropdownMenuItem>
          <DropdownMenuItem class="mt-0.5 rounded-lg px-2.5 py-2" variant="destructive" onSelect={onLogout}>
            <LogOut size={14} />
            <span>{m.dashboard_sign_out()}</span>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
</header>
