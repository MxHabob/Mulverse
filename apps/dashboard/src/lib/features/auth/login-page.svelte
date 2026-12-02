<script lang="ts">
  import { goto } from '$app/navigation';
  import AuthSignInCard from '@mulverse/auth/components/auth-sign-in-card.svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Link } from '@mulverse/ui/components/ui/link';
  import { auth } from '#lib/core/auth.js';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import { m } from '#lib/paraglide/messages.js';
  import { getLocale, getTextDirection, setLocale } from '#lib/paraglide/runtime.js';

  let locale = $state(getLocale() as DashboardLocale);

  function toggleLocale(): void {
    locale = locale === 'en' ? 'ar' : 'en';
    setLocale(locale, { reload: false });
    document.documentElement.lang = locale;
    document.documentElement.dir = getTextDirection(locale);
  }
</script>

<svelte:head><title>{m.dashboard_welcome_back()} · Mulverse</title></svelte:head>

<main class="relative flex min-h-screen flex-col items-center justify-center bg-background p-6">
  <div class="absolute inset-x-8 top-6 flex items-center justify-between max-[480px]:inset-x-5">
    <Link class="flex items-center gap-2 text-sm font-semibold text-foreground no-underline hover:no-underline" href="/login">
      <span class="grid size-7 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground">M</span>
      Mulverse
    </Link>
    <Button variant="ghost" size="sm" onclick={toggleLocale}>
      {locale === 'en' ? 'AR' : 'EN'}
    </Button>
  </div>

  <div class="flex w-full max-w-[380px] flex-col items-center gap-4">
    <AuthSignInCard
      {auth}
      labels={{
        title: m.dashboard_welcome_back(),
        email: m.dashboard_email_address(),
        password: m.dashboard_password(),
        continueLabel: m.dashboard_continue(),
        signingIn: m.dashboard_signing_in(),
      }}
      onAuthenticated={() => void goto('/', { replace: true })}
    />
    <p class="m-0 text-center text-xs text-muted-foreground">
      {m.dashboard_have_invitation()}
      <Link class="font-medium text-foreground" href="/accept-invitation">{m.dashboard_accept_invitation()}</Link>
    </p>
  </div>
</main>
