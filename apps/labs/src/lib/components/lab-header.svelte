<script lang="ts">
  import { Button } from "@mulverse/ui/components/ui/button";
  import { Link } from "@mulverse/ui/components/ui/link";
  import { m } from "#lib/paraglide/messages.js";
  import type { LabsLocale } from "#lib/labs-context";

  type Props = {
    showBack: boolean;
    locale: LabsLocale;
    isDark: boolean;
    onContact: () => void;
    onToggleLocale: () => void;
    onToggleTheme: () => void;
  };

  let {
    showBack,
    locale,
    isDark,
    onContact,
    onToggleLocale,
    onToggleTheme,
  }: Props = $props();
  let emphasized = $state(false);
  const targetLocale = $derived(locale === "en" ? "ar" : "en");
  const targetLanguage = $derived(
    targetLocale === "ar" ? m.language_arabic() : m.language_english()
  );
  const navigationLabel = $derived.by(() => {
    locale;
    return m.lab_main_navigation();
  });
  const aboutLabel = $derived.by(() => {
    locale;
    return showBack ? m.lab_about_return() : m.lab_nav_about();
  });
  const contactLabel = $derived.by(() => {
    locale;
    return m.lab_nav_contact();
  });
  const homeLabel = $derived.by(() => {
    locale;
    return m.lab_brand_home();
  });
</script>

<header class:lab-header--about={showBack} class="lab-header">
  <Link
    variant="muted"
    href="/"
    class="lab-brand lab-header__brand"
    aria-label={homeLabel}
    onpointerenter={() => (emphasized = true)}
    onpointerleave={() => (emphasized = false)}
    onfocus={() => (emphasized = true)}
    onblur={() => (emphasized = false)}
  >
    <span class="lab-brand__mark">
      <span class="interactive-face interactive-face--surprised lab-brand__face" class:interactive-face--happy={emphasized} aria-hidden="true">
        <span class="interactive-face__eye interactive-face__eye--left"></span>
        <span class="interactive-face__eye interactive-face__eye--right"></span>
        <span class="interactive-face__mouth"></span>
      </span>
      <span class="lab-brand__name" aria-hidden="true">
        <span class="lab-brand__name-inner">MULVERSE<span class="lab-brand__slash">:</span>LABS</span>
      </span>
    </span>
  </Link>

  <nav class="lab-header__nav" aria-label={navigationLabel}>
    {#if showBack}
      <Link variant="muted" class="lab-header__back" href="/">{aboutLabel}</Link>
    {:else}
      <Link variant="muted" href="/about">{aboutLabel}</Link>
    {/if}
    <Button variant="ghost" type="button" onclick={onContact}>{contactLabel}</Button>
    <Link variant="muted" href="https://www.mulverse.com" target="_blank" rel="noopener noreferrer">
      {m.lab_external_link()} <span aria-hidden="true">↗</span>
    </Link>
  </nav>

  <div class="lab-header__preferences">
    <Button
      variant="ghost"
      class="lab-language-toggle"
      type="button"
      aria-label={m.nav_language_switch({ language: targetLanguage })}
      onclick={onToggleLocale}
    >
      {targetLocale.toUpperCase()}
    </Button>
    <Button
      variant="ghost"
      class="lab-theme-toggle"
      type="button"
      aria-label={isDark ? m.nav_switch_to_light_theme() : m.nav_switch_to_dark_theme()}
      aria-pressed={isDark}
      onclick={onToggleTheme}
    >
      {isDark ? "W" : "B"}
      <span class="lab-theme-toggle__ring" aria-hidden="true"></span>
    </Button>
  </div>
</header>
