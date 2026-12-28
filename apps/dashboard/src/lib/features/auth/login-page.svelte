<script lang="ts">
import { goto } from "$app/navigation";
import { onMount } from "svelte";
import { Eye, EyeOff } from "@lucide/svelte";
import { Button } from "@mulverse/ui/components/ui/button";
import { Input } from "@mulverse/ui/components/ui/input";
import { Label } from "@mulverse/ui/components/ui/label";
import { Link } from "@mulverse/ui/components/ui/link";
import { auth } from "#lib/core/auth.js";
import { m } from "#lib/paraglide/messages.js";

let email = $state("");
let password = $state("");
let showPassword = $state(false);
let mfaCode = $state("");
let challengeToken = $state("");
let pending = $state(false);
let googleConfigured = $state(false);
let googleAuthorizeUrl = $state<string | null>(null);
let errorMessage = $state("");

onMount(async () => {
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
      errorMessage =
        err instanceof Error ? err.message : m.dashboard_invalid_sign_in();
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
    errorMessage =
      err instanceof Error ? err.message : m.dashboard_invalid_sign_in();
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
    errorMessage =
      err instanceof Error ? err.message : m.dashboard_invalid_sign_in();
  } finally {
    pending = false;
  }
}
</script>

<svelte:head>
  <title>{m.dashboard_employee_sign_in()} · Mulverse</title>
</svelte:head>

<div class="mb-7 flex flex-col items-center text-center">
  <h1 class="text-2xl font-semibold tracking-tight text-foreground">
    {challengeToken ? m.dashboard_login_mfa_title() : m.dashboard_employee_sign_in()}
  </h1>
  <p class="mt-1.5 text-xs text-muted-foreground">
    {challengeToken ? m.dashboard_login_mfa_subtitle() : m.dashboard_employee_sign_in_subtitle()}
  </p>
</div>

{#if errorMessage}
  <div
    class="mb-5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
    role="alert"
  >
    {errorMessage}
  </div>
{/if}

{#if challengeToken}
  <form class="flex flex-col gap-4" onsubmit={handleMfa}>
    <div class="flex flex-col gap-1.5">
      <Label for="mfa-code" class="text-xs font-medium">{m.dashboard_login_mfa_title()}</Label>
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
    <Button type="submit" class="h-10 w-full" loading={pending}>
      {m.dashboard_login_verify()}
    </Button>
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onclick={() => {
        challengeToken = "";
        mfaCode = "";
        errorMessage = "";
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
      class="h-10 w-full justify-center gap-2.5 rounded-lg border-border bg-card/50 hover:bg-muted"
      onclick={() => {
        if (googleAuthorizeUrl) window.location.href = googleAuthorizeUrl;
      }}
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
    <div class="my-6 flex items-center gap-3">
      <span class="h-px flex-1 bg-border"></span>
      <span class="text-xs text-muted-foreground">{m.dashboard_login_or()}</span>
      <span class="h-px flex-1 bg-border"></span>
    </div>
  {/if}

  <form class="flex flex-col gap-4" onsubmit={handleLogin}>
    <div class="flex flex-col gap-1.5">
      <Label for="login-email" class="text-xs font-medium text-foreground">
        {m.dashboard_email_address()}
      </Label>
      <Input
        id="login-email"
        type="email"
        autocomplete="email"
        placeholder="name@mulverse.com"
        class="h-10 bg-card/40"
        bind:value={email}
        required
      />
    </div>

    <div class="flex flex-col gap-1.5">
      <Label for="login-password" class="text-xs font-medium text-foreground">
        {m.dashboard_password()}
      </Label>
      <div class="relative">
        <Input
          id="login-password"
          type={showPassword ? "text" : "password"}
          autocomplete="current-password"
          placeholder={m.dashboard_password_placeholder()}
          class="h-10 bg-card/40 pe-10"
          bind:value={password}
          required
        />
        <button
          type="button"
          aria-label={m.dashboard_login_show_password()}
          onclick={() => (showPassword = !showPassword)}
          class="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
        >
          {#if showPassword}
            <EyeOff size={15} />
          {:else}
            <Eye size={15} />
          {/if}
        </button>
      </div>
    </div>

    <Button
      type="submit"
      variant="outline"
      class="mt-2 h-10 w-full border-border bg-card/60 font-medium hover:bg-muted"
      loading={pending}
      loadingLabel={m.dashboard_signing_in()}
    >
      {m.dashboard_continue()}
    </Button>
  </form>
{/if}

<p class="mt-6 text-center text-xs text-muted-foreground">
  <span>{m.dashboard_have_invitation()}</span>
  <Link class="ms-1 font-medium text-foreground underline underline-offset-4" href="/accept-invitation">
    {m.dashboard_accept_invitation()}
  </Link>
</p>
