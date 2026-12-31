<script lang="ts">
import { afterNavigate, onNavigate } from "$app/navigation";
import { page } from "$app/state";
import { prefersReducedMotion } from "@mulverse/ui";
import { InteractionProvider } from "@mulverse/ui/interactions";
import { onMount, setContext } from "svelte";
import type { LayoutProps } from "./$types";
import ContactDrawer from "#lib/components/contact-drawer.svelte";
import FluidCursor from "#lib/components/fluid-cursor.svelte";
import Header from "#lib/components/header.svelte";
import LabsLoader from "#lib/components/labs-loader.svelte";
import { m } from "#lib/paraglide/messages.js";
import {
  getLocale,
  getTextDirection,
  setLocale,
} from "#lib/paraglide/runtime.js";
import {
  LABS_CONTEXT,
  type LabsContext,
  type LabsLocale,
  type LabsTheme,
} from "#lib/labs-context";
import "../index.css";

function readInitialTheme(): {
  mode: "system" | LabsTheme;
  resolved: LabsTheme;
} {
  if (typeof document === "undefined") {
    return { mode: "system", resolved: "dark" };
  }
  try {
    const stored = localStorage.getItem("vite-ui-theme");
    const mode =
      stored === "light" || stored === "dark" || stored === "system"
        ? stored
        : "system";
    const isDark = document.documentElement.classList.contains("dark");
    return { mode, resolved: isDark ? "dark" : "light" };
  } catch {
    return { mode: "system", resolved: "dark" };
  }
}

const initialTheme = readInitialTheme();
let { children }: LayoutProps = $props();
let contactOpen = $state(false);
let loaderVisible = $state(true);
let routeNavigating = $state(false);
let theme = $state<"system" | LabsTheme>(initialTheme.mode);
const labsContext = $state<LabsContext>({
  locale: { current: "en" },
  theme: { resolved: initialTheme.resolved },
  archive: { hasLoaded: false },
});

const showBack = $derived(page.url.pathname !== "/");
const description = $derived.by(() => {
  labsContext.locale.current;
  return m.lab_meta_description();
});

setContext(LABS_CONTEXT, labsContext);

function applyTheme(): void {
  if (typeof document === "undefined") return;
  // Default to space black on the archive, but honor explicit choices everywhere.
  const isDark =
    theme === "system"
      ? !showBack || window.matchMedia("(prefers-color-scheme: dark)").matches
      : theme === "dark";
  const resolved: LabsTheme = isDark ? "dark" : "light";
  labsContext.theme.resolved = resolved;
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.classList.toggle("light", !isDark);
}

function toggleLocale(): void {
  const nextLocale: LabsLocale =
    labsContext.locale.current === "en" ? "ar" : "en";
  setLocale(nextLocale, { reload: false });
  labsContext.locale.current = nextLocale;
  document.documentElement.lang = nextLocale;
  document.documentElement.dir = getTextDirection(nextLocale);
}

function toggleTheme(): void {
  theme = labsContext.theme.resolved === "dark" ? "light" : "dark";
  applyTheme();
  try {
    localStorage.setItem("vite-ui-theme", theme);
  } catch {
    // Switching still works for this session if the browser blocks storage.
  }
}

$effect(() => {
  theme;
  applyTheme();
});

onNavigate(async ({ from, to }) => {
  if (!from || !to || from.url.pathname === to.url.pathname) return;
  if (prefersReducedMotion()) return;

  routeNavigating = true;
  loaderVisible = true;
  await new Promise<void>((resolve) => window.setTimeout(resolve, 220));
});

afterNavigate(({ from, to }) => {
  if (from && to) {
    const win = window as Window & { dataLayer?: Record<string, unknown>[] };
    win.dataLayer?.push({
      event: "page_view",
      page_path: to.url.pathname + to.url.search,
      page_title: document.title,
    });
  }
  if (!routeNavigating) return;
  window.setTimeout(() => {
    loaderVisible = false;
    window.setTimeout(() => {
      routeNavigating = false;
    }, 300);
  }, 80);
});

onMount(() => {
  const locale = getLocale() as LabsLocale;
  labsContext.locale.current = locale;
  document.documentElement.lang = locale;
  document.documentElement.dir = getTextDirection(locale);

  const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
  colorScheme.addEventListener("change", applyTheme);
  applyTheme();

  return () => {
    colorScheme.removeEventListener("change", applyTheme);
  };
});
</script>

<svelte:head>
  <meta name="description" content={description} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Mulverse Labs" />
  <meta property="og:title" content="Mulverse Labs — Interactive archive" />
  <meta property="og:description" content={description} />
  <meta property="og:image" content="https://labs.mulverse.com/brand/mulverse-og.png" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Mulverse Labs — Interactive archive" />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content="https://labs.mulverse.com/brand/mulverse-og.png" />
</svelte:head>

<InteractionProvider>
  <Header
    {showBack}
    locale={labsContext.locale.current}
    isDark={labsContext.theme.resolved === "dark"}
    onContact={() => (contactOpen = true)}
    onToggleLocale={toggleLocale}
    onToggleTheme={toggleTheme}
  />
  <div class="relative min-h-svh">
    {@render children()}
  </div>
  <LabsLoader
    visible={loaderVisible}
    navigating={routeNavigating}
    onProgressComplete={() => {
      if (!routeNavigating) loaderVisible = false;
    }}
  />
  <ContactDrawer open={contactOpen} onClose={() => (contactOpen = false)} />
  {#if page.url.pathname !== "/"}
    <FluidCursor />
  {/if}
</InteractionProvider>
