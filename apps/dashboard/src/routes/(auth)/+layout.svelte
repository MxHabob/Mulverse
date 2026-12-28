<script lang="ts">
import type { Snippet } from "svelte";
import { ArrowLeft } from "@lucide/svelte";
import { Logo } from "@mulverse/ui/components/ui/logo";
import type { DashboardLocale } from "#lib/core/dashboard-context.js";
import { m } from "#lib/paraglide/messages.js";
import {
  getLocale,
  getTextDirection,
  setLocale,
} from "#lib/paraglide/runtime.js";

let { children }: { children: Snippet } = $props();
let locale = $state(getLocale() as DashboardLocale);

function toggleLocale(): void {
  locale = locale === "en" ? "ar" : "en";
  setLocale(locale, { reload: false });
  document.documentElement.lang = locale;
  document.documentElement.dir = getTextDirection(locale);
}
</script>

<main class="auth-shell grid min-h-dvh grid-cols-1 bg-background text-foreground lg:grid-cols-[44%_1fr]">
  <!-- Brand Showcase Panel -->
  <aside class="login-brand-panel hidden flex-col items-center justify-center px-10 py-16 lg:flex">
    <div class="login-mesh-glow" aria-hidden="true"></div>
    <div class="login-mesh" aria-hidden="true"></div>
    <div class="relative z-10 flex max-w-sm flex-col items-center text-center">
      <div class="mb-7">
        <Logo size="lg" class="h-16 w-auto" />
      </div>
      {#key locale}
        <h2 class="text-2xl font-semibold tracking-tight text-foreground">
          {m.dashboard_workspace()}
        </h2>
      {/key}
    </div>
  </aside>

  <!-- Auth Content Panel -->
  <section class="flex min-h-dvh flex-col justify-between px-4 py-5 sm:px-8 sm:py-6">
    {#key locale}
      <header class="flex items-center justify-between text-xs text-muted-foreground">
        <a
          href="https://www.mulverse.com"
          class="inline-flex items-center gap-1.5 transition hover:text-foreground"
        >
          <ArrowLeft size={14} class="rtl:rotate-180" />
          <span>mulverse.com</span>
        </a>
        <button
          type="button"
          class="font-medium transition hover:text-foreground"
          onclick={toggleLocale}
        >
          {locale === "en" ? "العربية" : "English"}
        </button>
      </header>

      <div class="mx-auto my-auto w-full max-w-[400px] py-6 sm:py-10">
        <div class="mb-6 flex justify-center lg:hidden">
          <Logo size="md" class="h-10 w-auto" />
        </div>
        {@render children()}
      </div>

      <footer class="text-center text-[11px] text-muted-foreground">
        {m.dashboard_secure_platform_access()}
      </footer>
    {/key}
  </section>
</main>

<style>
  .login-brand-panel {
    --mesh-x-start: 12%;
    --mesh-x-end: 88%;
    position: relative;
    overflow: hidden;
    background: var(--color-background);
  }

  @media (min-width: 1024px) {
    :global(html[dir="rtl"]) .auth-shell {
      grid-template-columns: 1fr 44%;
    }

    :global(html[dir="rtl"]) .login-brand-panel {
      order: 2;
    }
  }

  .login-mesh-glow {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background:
      radial-gradient(
        circle at var(--mesh-x-start) 38%,
        color-mix(in srgb, var(--brand-primary) 26%, transparent),
        transparent 52%
      ),
      radial-gradient(
        circle at var(--mesh-x-end) 88%,
        color-mix(in srgb, var(--brand-accent-ember) 22%, transparent),
        transparent 48%
      );
  }

  .login-mesh {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background-image: radial-gradient(
      color-mix(in srgb, var(--color-foreground) 38%, transparent) 1.4px,
      transparent 1.4px
    );
    background-size: 10px 10px;
    mask-image:
      radial-gradient(ellipse at var(--mesh-x-start) 40%, var(--color-foreground) 0%, transparent 56%),
      radial-gradient(ellipse at var(--mesh-x-end) 88%, var(--color-foreground) 0%, transparent 52%);
  }
</style>
