<script lang="ts">
  import { goto } from '$app/navigation';
  import { loginUser } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card } from '@mulverse/ui/components/ui/card';
  import { Link } from '@mulverse/ui/components/ui/link';
  import { extractErrorMessage } from '#lib/api.js';
  import { setSession } from '#lib/core/auth.js';
  import { m } from '#lib/paraglide/messages.js';
  import { getLocale, getTextDirection, setLocale } from '#lib/paraglide/runtime.js';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import LoginForm from '#lib/features/auth/login-form.svelte';

  let locale = $state(getLocale() as DashboardLocale);
  const copy = $derived.by(() => {
    locale;
    return {
      title: m.dashboard_welcome_back(),
      description: m.dashboard_sign_in_description(),
      haveInvitation: m.dashboard_have_invitation(),
      acceptInvitation: m.dashboard_accept_invitation(),
      platform: m.dashboard_platform_brand(),
      footer: m.dashboard_secure_platform_access(),
      invalidSignIn: m.dashboard_invalid_sign_in(),
      connectionError: m.dashboard_auth_connection_error(),
      language: m.nav_language_switch({ language: locale === 'en' ? m.language_arabic() : m.language_english() }),
    };
  });

  function toggleLocale(): void {
    locale = locale === 'en' ? 'ar' : 'en';
    setLocale(locale, { reload: false });
    document.documentElement.lang = locale;
    document.documentElement.dir = getTextDirection(locale);
  }

  async function submitLogin(values: { email: string; password: string }): Promise<void> {
    try {
      const response = await loginUser({ body: { email: values.email, password: values.password || undefined } });
      if (response.error) throw new Error(extractErrorMessage(response.error, copy.invalidSignIn));
      const session = response.data;
      if (!session?.session_token || !session.user) throw new Error('The server returned an invalid sign-in response.');
      setSession(session.user, session.session_token);
      await goto('/', { replace: true });
    } catch (reason) {
      throw new Error(extractErrorMessage(reason, copy.connectionError));
    }
  }
</script>

<svelte:head><title>{copy.title} · Mulverse</title></svelte:head>

<main class="relative flex min-h-screen flex-col items-center justify-center bg-background p-[26px]">
  <div class="absolute inset-x-8 top-7 flex items-center justify-between max-[420px]:inset-x-5"><Link class="flex items-center gap-[9px] text-[13px] font-semibold no-underline hover:no-underline" href="/login" variant="secondary"><span class="inline-flex size-[27px] items-center justify-center rounded-md bg-primary text-[13px] font-bold text-primary-foreground">M</span> Mulverse</Link><Button variant="ghost" size="sm" aria-label={copy.language} onclick={toggleLocale}>{locale === 'en' ? 'AR' : 'EN'}</Button></div>
  <Card class="w-full max-w-[390px] gap-0 p-[29px] shadow-[var(--shadow-sm)] max-[420px]:px-[19px] max-[420px]:py-[23px]">
    <div class="text-[9px] font-semibold tracking-[0.1em] text-primary">{copy.platform}</div>
    <h1 class="mt-2.5 mb-[5px] text-[21px] font-semibold tracking-[-0.035em] rtl:tracking-normal">{copy.title}</h1>
    <p class="mt-0 mb-[22px] text-[11px] text-muted-foreground">{copy.description}</p>
    <LoginForm onSubmit={submitLogin} />
    <div class="mt-5 border-t border-border pt-[15px] text-center text-[10px] text-muted-foreground">{copy.haveInvitation} <Link class="font-medium" href="/accept-invitation">{copy.acceptInvitation}</Link></div>
  </Card>
  <footer class="absolute bottom-5 text-[9px] text-muted-foreground">© {new Date().getFullYear()} Mulverse <span class="px-[5px]">·</span> {copy.footer}</footer>
</main>
