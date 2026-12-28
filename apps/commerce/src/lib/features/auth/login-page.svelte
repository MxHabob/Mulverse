<script lang="ts">
import { MULVERSE_MARK } from "@mulverse/identity";
import { goto } from "$app/navigation";
import { onMount } from "svelte";
import { Moon, Sun } from "@lucide/svelte";
import { Button } from "@mulverse/ui/components/ui/button";
import { Input } from "@mulverse/ui/components/ui/input";
import { Label } from "@mulverse/ui/components/ui/label";
import { Link } from "@mulverse/ui/components/ui/link";
import MulverseBrand from "#lib/components/mulverse-brand.svelte";
import { auth } from "#lib/core/auth.js";
import { syncFaviconTheme } from "#lib/core/brand-favicon.js";
import type { DashboardLocale } from "#lib/core/dashboard-context.js";
import { m } from "#lib/paraglide/messages.js";
import {
  getLocale,
  getTextDirection,
  setLocale,
} from "#lib/paraglide/runtime.js";

let locale = $state(getLocale() as DashboardLocale);
let darkTheme = $state(false);
let email = $state("");
let password = $state("");
let mfaCode = $state("");
let challengeToken = $state("");
let pending = $state(false);
let googleConfigured = $state(false);
let googleAuthorizeUrl = $state<string | null>(null);
let errorMessage = $state("");

const copy = $derived.by(() => {
  locale;
  return {
    title: m.dashboard_employee_sign_in(),
    subtitle: m.dashboard_employee_sign_in_subtitle(),
    email: m.dashboard_email_address(),
    password: m.dashboard_password(),
    passwordPlaceholder: m.dashboard_password_placeholder(),
    continueLabel: m.dashboard_continue(),
    signingIn: m.dashboard_signing_in(),
    haveInvitation: m.dashboard_have_invitation(),
    acceptInvitation: m.dashboard_accept_invitation(),
    invalidSignIn: m.dashboard_invalid_sign_in(),
    footer: m.dashboard_secure_platform_access(),
  };
});

function toggleLocale(): void {
  locale = locale === "en" ? "ar" : "en";
  setLocale(locale, { reload: false });
  document.documentElement.lang = locale;
  document.documentElement.dir = getTextDirection(locale);
}

function toggleTheme(): void {
  darkTheme = !darkTheme;
  document.documentElement.classList.toggle("dark", darkTheme);
  document.documentElement.classList.toggle("light", !darkTheme);
  localStorage.setItem("mulverse-commerce-theme", darkTheme ? "dark" : "light");
  syncFaviconTheme(darkTheme);
}

onMount(async () => {
  darkTheme = document.documentElement.classList.contains("dark");
  syncFaviconTheme(darkTheme);
  const currentUrl = new URL(window.location.href);
  const code = currentUrl.searchParams.get("code");
  const state = currentUrl.searchParams.get("state");
  const redirectUri = `${window.location.origin}${window.location.pathname}`;

  if (code) {
    pending = true;
    try {
      const result = await auth.completeGoogleOAuth(code, state, redirectUri);
      window.history.replaceState({}, "", window.location.pathname);
      if (result.status === "mfa_required") {
        challengeToken = result.challengeToken;
      } else {
        await goto("/", { replace: true });
      }
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : copy.invalidSignIn;
    } finally {
      pending = false;
    }
    return;
  }

  const google = await auth.getGoogleOAuthUrl(redirectUri);
  googleConfigured = google.configured;
  googleAuthorizeUrl = google.authorizeUrl;
});

async function handleLogin(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  errorMessage = "";
  pending = true;
  try {
    const result = await auth.login(email.trim(), password);
    if (result.status === "mfa_required") {
      challengeToken = result.challengeToken;
      mfaCode = "";
    } else {
      await goto("/", { replace: true });
    }
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : copy.invalidSignIn;
  } finally {
    pending = false;
  }
}

async function handleMfa(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  errorMessage = "";
  pending = true;
  try {
    const result = await auth.verifyMfaChallenge(challengeToken, mfaCode);
    if (result.status === "authenticated") {
      await goto("/", { replace: true });
    }
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : copy.invalidSignIn;
  } finally {
    pending = false;
  }
}
</script>

<svelte:head>
  <title>{copy.title} · Mulverse</title>
</svelte:head>

<main class="sign-in">
  <div class="brand-panel" aria-hidden="true">
    <svg viewBox={MULVERSE_MARK.viewBox} fill="currentColor">
      <path d={MULVERSE_MARK.path} />
    </svg>
  </div>
  <div class="dash-glass-ledger relative w-full max-w-[420px] overflow-hidden rounded-none">
    <span class="dash-glass-sheen pointer-events-none absolute inset-x-0 top-0 h-28" aria-hidden="true"></span>
    <div class="relative px-8 pt-8 pb-7">
      <div class="mb-6 flex flex-col items-center text-center">
        <div class="mb-4 flex items-center justify-center">
          <MulverseBrand variant="full" size="md" priority />
        </div>
        <h1 class="m-0 text-lg font-semibold tracking-tight text-foreground">
          {challengeToken
            ? (locale === 'ar' ? 'التحقق الثنائي' : 'Two-factor verification')
            : copy.title}
        </h1>
        <p class="mt-1 mb-0 text-xs text-muted-foreground">
          {challengeToken
            ? (locale === 'ar' ? 'أدخل الرمز المكون من 6 أرقام من تطبيق المصادقة' : 'Enter the 6-digit code from your authenticator app')
            : copy.subtitle}
        </p>
      </div>

      {#if errorMessage}
        <div class="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive" role="alert">
          {errorMessage}
        </div>
      {/if}

      {#if challengeToken}
        <form class="flex flex-col gap-4" onsubmit={handleMfa}>
          <div class="flex flex-col gap-1.5">
            <Label for="mfa-code" class="text-xs font-medium">Authentication code</Label>
            <Input
              id="mfa-code"
              inputmode="numeric"
              autocomplete="one-time-code"
              maxlength={6}
              placeholder="000000"
              class="h-10 text-center font-mono text-base tracking-[0.3em]"
              bind:value={mfaCode}
              required
            />
          </div>
          <Button type="submit" class="h-9 w-full" loading={pending}>
            Verify
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onclick={() => {
              challengeToken = '';
              mfaCode = '';
              errorMessage = '';
            }}
          >
            {m.dashboard_cancel()}
          </Button>
        </form>
      {:else}
        {#if googleConfigured && googleAuthorizeUrl}
          <Button
            type="button"
            variant="outline"
            class="h-9 w-full justify-center gap-2 rounded-lg"
            onclick={() => { if (googleAuthorizeUrl) window.location.href = googleAuthorizeUrl; }}
            disabled={pending}
          >
            <svg class="size-4" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z" />
              <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
            </svg>
            <span>Google</span>
          </Button>
          <div class="my-5 flex items-center gap-3">
            <span class="h-px flex-1 bg-border"></span>
            <span class="text-[11px] text-muted-foreground">or</span>
            <span class="h-px flex-1 bg-border"></span>
          </div>
        {/if}

        <form class="flex flex-col gap-4" onsubmit={handleLogin}>
          <div class="flex flex-col gap-1.5">
            <Label for="login-email" class="text-xs font-medium">{copy.email}</Label>
            <Input
              id="login-email"
              type="email"
              autocomplete="email"
              placeholder="you@company.com"
              class="h-9"
              bind:value={email}
              required
            />
          </div>
          <div class="flex flex-col gap-1.5">
            <Label for="login-password" class="text-xs font-medium">{copy.password}</Label>
            <Input
              id="login-password"
              type="password"
              autocomplete="current-password"
              placeholder={copy.passwordPlaceholder}
              class="h-9"
              bind:value={password}
              required
            />
          </div>
          <Button type="submit" class="mt-1 h-10 w-full bg-primary text-primary-foreground hover:bg-primary/90" loading={pending} loadingLabel={copy.signingIn}>
            {copy.continueLabel}
          </Button>
        </form>
      {/if}
    </div>

    <div class="border-t border-[var(--dash-hairline)] bg-foreground/[0.025] px-8 py-3.5 text-center text-xs text-muted-foreground">
      <span>{copy.haveInvitation}</span>
      <Link class="ms-1 font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground" href="/accept-invitation">
        {copy.acceptInvitation}
      </Link>
    </div>
    <div class="flex items-center justify-between border-t border-[var(--dash-hairline)] bg-foreground/[0.02] px-8 py-2.5 text-[11px] text-muted-foreground">
      <span>{copy.footer}</span>
      <div class="flex items-center gap-1.5">
        <button
          type="button"
          class="dash-glass-pill inline-flex size-7 items-center justify-center rounded-none text-foreground"
          aria-label={darkTheme ? m.dashboard_switch_to_light() : m.dashboard_switch_to_dark()}
          title={darkTheme ? m.dashboard_switch_to_light() : m.dashboard_switch_to_dark()}
          onclick={toggleTheme}
        >
          {#if darkTheme}<Sun size={12.5} />{:else}<Moon size={12.5} />{/if}
        </button>
        <button type="button" class="dash-glass-pill rounded-none px-3 py-1 font-medium text-foreground" onclick={toggleLocale}>
          {locale === 'en' ? 'العربية' : 'English'}
        </button>
      </div>
    </div>
  </div>
</main>

<style>
  .sign-in {
    display: grid;
    grid-template-columns: 38% 1fr;
    min-height: 100svh;
    justify-items: center;
    align-items: center;
    background-color: var(--canvas);
  }

  .brand-panel {
    position: relative;
    align-self: stretch;
    width: 100%;
    display: grid;
    place-items: center;
    overflow: hidden;
    color: var(--primary);
    background:
      radial-gradient(ellipse closest-side, var(--focus-halo), transparent 66%),
      var(--structure);
  }

  .brand-panel svg {
    position: absolute;
    width: min(70%, 37svh);
    filter: drop-shadow(0 16px 36px color-mix(in srgb, var(--primary) 24%, transparent));
  }

  .sign-in .dash-glass-ledger {
    width: min(420px, 100% - 2rem);
    margin-block: 2rem;
  }

  @media (max-width: 48rem) {
    .sign-in {
      grid-template-columns: 1fr;
      align-content: center;
      isolation: isolate;
      position: relative;
    }

    .brand-panel {
      position: absolute;
      inset: 0;
      z-index: -1;
      background: radial-gradient(
        ellipse 95% 58% at 50% 50%,
        var(--structure) 60%,
        var(--focus-halo) 69%,
        var(--primary) 70%,
        var(--structure) 74%,
        var(--canvas) 80%
      );
    }

    .brand-panel svg {
      display: none;
    }
  }
</style>
