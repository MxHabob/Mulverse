<script lang="ts">
  import { page } from "$app/state";
  import { InteractionProvider } from "@mulverse/ui/interactions";
  import { onMount, setContext } from "svelte";
  import { quintOut } from "svelte/easing";
  import { fade } from "svelte/transition";
  import type { LayoutProps } from "./$types";
  import ContactDrawer from "#lib/components/contact-drawer.svelte";
  import Header from "#lib/components/header.svelte";
  import { m } from "#lib/paraglide/messages.js";
  import { getLocale, getTextDirection, setLocale } from "#lib/paraglide/runtime.js";
  import { LABS_CONTEXT, type LabsContext, type LabsLocale, type LabsTheme } from "#lib/labs-context";
  import "../index.css";

  let { children }: LayoutProps = $props();
  let contactOpen = $state(false);
  let theme = $state<"system" | LabsTheme>("system");
  const labsContext = $state<LabsContext>({
    locale: { current: "en" },
    theme: { resolved: "dark" },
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
    const isDark =
      theme === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
        : theme === "dark";
    const resolved: LabsTheme = isDark ? "dark" : "light";
    labsContext.theme.resolved = resolved;
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.classList.toggle("light", !isDark);
  }

  function toggleLocale(): void {
    const nextLocale: LabsLocale = labsContext.locale.current === "en" ? "ar" : "en";
    setLocale(nextLocale, { reload: false });
    labsContext.locale.current = nextLocale;
    document.documentElement.lang = nextLocale;
    document.documentElement.dir = getTextDirection(nextLocale);
  }

  function toggleTheme(): void {
    theme = labsContext.theme.resolved === "dark" ? "light" : "dark";
    localStorage.setItem("vite-ui-theme", theme);
    applyTheme();
  }

  $effect(() => {
    theme;
    applyTheme();
  });

  onMount(() => {
    const storedTheme = localStorage.getItem("vite-ui-theme");
    if (storedTheme === "light" || storedTheme === "dark" || storedTheme === "system") {
      theme = storedTheme;
    }

    const locale = getLocale() as LabsLocale;
    labsContext.locale.current = locale;
    document.documentElement.lang = locale;
    document.documentElement.dir = getTextDirection(locale);

    const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
    colorScheme.addEventListener("change", applyTheme);
    applyTheme();

    return () => colorScheme.removeEventListener("change", applyTheme);
  });
</script>

<svelte:head>
  <meta name="description" content={description} />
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
  {#key page.url.pathname}
    <div
      class="relative min-h-svh"
      in:fade={{ duration: 240, easing: quintOut }}
      out:fade={{ duration: 160, easing: quintOut }}
    >
      {@render children()}
    </div>
  {/key}
  <ContactDrawer open={contactOpen} onClose={() => (contactOpen = false)} />
</InteractionProvider>
