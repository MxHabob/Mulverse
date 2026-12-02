<script lang="ts">
  import { onMount } from 'svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import type { AuthLoginResult, MulverseAuth } from '../store.js';

  type Labels = {
    title?: string;
    email?: string;
    password?: string;
    continueLabel?: string;
    signingIn?: string;
    continueWithGoogle?: string;
    orDivider?: string;
    mfaTitle?: string;
    mfaCodeLabel?: string;
    mfaVerify?: string;
    mfaBack?: string;
  };

  type Props = {
    auth: MulverseAuth;
    redirectUri?: string;
    labels?: Labels;
    onAuthenticated?: (result: Extract<AuthLoginResult, { status: 'authenticated' }>) => void;
  };

  let { auth, redirectUri, labels = {}, onAuthenticated }: Props = $props();

  let email = $state('');
  let password = $state('');
  let mfaCode = $state('');
  let challengeToken = $state('');
  let pending = $state(false);
  let googleConfigured = $state(false);
  let googleAuthorizeUrl = $state<string | null>(null);
  let errorMessage = $state('');

  const copy = $derived({
    title: labels.title ?? 'Sign in to Mulverse',
    email: labels.email ?? 'Email address',
    password: labels.password ?? 'Password',
    continueLabel: labels.continueLabel ?? 'Continue',
    signingIn: labels.signingIn ?? 'Signing in…',
    continueWithGoogle: labels.continueWithGoogle ?? 'Continue with Google',
    orDivider: labels.orDivider ?? 'or',
    mfaTitle: labels.mfaTitle ?? 'Two-factor verification',
    mfaCodeLabel: labels.mfaCodeLabel ?? '6-digit authentication code',
    mfaVerify: labels.mfaVerify ?? 'Verify',
    mfaBack: labels.mfaBack ?? 'Back',
  });

  onMount(async () => {
    const currentUrl = new URL(window.location.href);
    const code = currentUrl.searchParams.get('code');
    const state = currentUrl.searchParams.get('state');
    const resolvedRedirect = redirectUri ?? `${window.location.origin}${window.location.pathname}`;

    if (code) {
      pending = true;
      try {
        const result = await auth.completeGoogleOAuth(code, state, resolvedRedirect);
        window.history.replaceState({}, '', window.location.pathname);
        if (result.status === 'mfa_required') {
          challengeToken = result.challengeToken;
        } else {
          onAuthenticated?.(result);
        }
      } catch (err) {
        errorMessage = err instanceof Error ? err.message : 'Google sign-in failed.';
      } finally {
        pending = false;
      }
      return;
    }

    const google = await auth.getGoogleOAuthUrl(resolvedRedirect);
    googleConfigured = google.configured;
    googleAuthorizeUrl = google.authorizeUrl;
  });

  async function handleLogin(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    errorMessage = '';
    pending = true;
    try {
      const result = await auth.login(email.trim(), password);
      if (result.status === 'mfa_required') {
        challengeToken = result.challengeToken;
        mfaCode = '';
      } else {
        onAuthenticated?.(result);
      }
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Invalid credentials.';
    } finally {
      pending = false;
    }
  }

  async function handleMfa(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    errorMessage = '';
    pending = true;
    try {
      const result = await auth.verifyMfaChallenge(challengeToken, mfaCode);
      if (result.status === 'authenticated') {
        onAuthenticated?.(result);
      }
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Invalid verification code.';
    } finally {
      pending = false;
    }
  }

  function handleGoogleClick(): void {
    if (googleAuthorizeUrl) {
      window.location.href = googleAuthorizeUrl;
    }
  }
</script>

<Card class="w-full max-w-[380px] gap-0 rounded-xl border-border bg-card shadow-[var(--shadow-lg)]">
  <CardHeader class="px-6 pt-6 pb-4 text-center">
    <CardTitle class="text-base font-semibold tracking-tight text-foreground">
      {challengeToken ? copy.mfaTitle : copy.title}
    </CardTitle>
  </CardHeader>
  <CardContent class="px-6 pt-0 pb-6">
    {#if errorMessage}
      <p class="mb-4 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">
        {errorMessage}
      </p>
    {/if}

    {#if challengeToken}
      <form class="flex flex-col gap-3.5" onsubmit={handleMfa}>
        <div class="flex flex-col gap-1.5">
          <Label for="mfa-code" class="text-xs font-medium">{copy.mfaCodeLabel}</Label>
          <Input
            id="mfa-code"
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength={6}
            placeholder="000000"
            class="text-center font-mono text-base tracking-[0.25em]"
            bind:value={mfaCode}
            required
          />
        </div>
        <Button type="submit" class="w-full" loading={pending}>
          {copy.mfaVerify}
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
          {copy.mfaBack}
        </Button>
      </form>
    {:else}
      {#if googleConfigured && googleAuthorizeUrl}
        <Button type="button" variant="outline" class="w-full gap-2" onclick={handleGoogleClick} disabled={pending}>
          <svg class="size-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z" />
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
          </svg>
          {copy.continueWithGoogle}
        </Button>
        <div class="my-4 flex items-center gap-3">
          <span class="h-px flex-1 bg-border"></span>
          <span class="text-[11px] text-muted-foreground">{copy.orDivider}</span>
          <span class="h-px flex-1 bg-border"></span>
        </div>
      {/if}

      <form class="flex flex-col gap-3.5" onsubmit={handleLogin}>
        <div class="flex flex-col gap-1.5">
          <Label for="auth-email" class="text-xs font-medium">{copy.email}</Label>
          <Input
            id="auth-email"
            type="email"
            autocomplete="email"
            placeholder="you@company.com"
            bind:value={email}
            required
          />
        </div>
        <div class="flex flex-col gap-1.5">
          <Label for="auth-password" class="text-xs font-medium">{copy.password}</Label>
          <Input
            id="auth-password"
            type="password"
            autocomplete="current-password"
            bind:value={password}
            required
          />
        </div>
        <Button type="submit" class="mt-1 w-full" loading={pending} loadingLabel={copy.signingIn}>
          {copy.continueLabel}
        </Button>
      </form>
    {/if}
  </CardContent>
</Card>
