<script lang="ts">
  import { page } from '$app/state';
  import { Check } from '@lucide/svelte';
  import { acceptInvitation } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card } from '@mulverse/ui/components/ui/card';
  import { Link } from '@mulverse/ui/components/ui/link';
  import { extractErrorMessage } from '#lib/api.js';
  import { m } from '#lib/paraglide/messages.js';
  import { getLocale, getTextDirection, setLocale } from '#lib/paraglide/runtime.js';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import InvitationAcceptanceForm from '#lib/features/auth/invitation-acceptance-form.svelte';

  let locale = $state(getLocale() as DashboardLocale);
  const token = page.url.searchParams.get('token') ?? '';
  const email = page.url.searchParams.get('email') ?? '';
  let done = $state(false);
  const copy = $derived.by(() => {
    locale;
    return {
      title: done ? m.dashboard_invitation_accepted() : m.dashboard_accept_invitation(),
      description: done ? m.dashboard_invitation_description() : m.dashboard_invitation_details(),
      workspaceAccess: m.dashboard_workspace_access(),
      continue: m.dashboard_continue_to_sign_in(),
      back: m.dashboard_back_to_sign_in(),
      platform: m.dashboard_platform_brand(),
      footer: m.dashboard_secure_platform_access(),
      invalidInvitation: m.dashboard_invalid_invitation(),
      invitationError: m.dashboard_invitation_error(),
      language: m.nav_language_switch({ language: locale === 'en' ? m.language_arabic() : m.language_english() }),
    };
  });

  function toggleLocale(): void {
    locale = locale === 'en' ? 'ar' : 'en';
    setLocale(locale, { reload: false });
    document.documentElement.lang = locale;
    document.documentElement.dir = getTextDirection(locale);
  }

  async function accept(values: { token: string; email: string }): Promise<void> {
    try {
      const response = await acceptInvitation({ body: values });
      if (response.error) throw new Error(extractErrorMessage(response.error, copy.invalidInvitation));
      done = true;
    } catch (reason) {
      throw new Error(extractErrorMessage(reason, copy.invitationError));
    }
  }
</script>

<svelte:head><title>{copy.title} · Mulverse</title></svelte:head>

<main class="relative flex min-h-screen flex-col items-center justify-center bg-background p-[26px]">
  <div class="absolute inset-x-8 top-7 flex items-center justify-between max-[420px]:inset-x-5"><Link class="flex items-center gap-[9px] text-[13px] font-semibold no-underline hover:no-underline" href="/login" variant="secondary"><span class="inline-flex size-[27px] items-center justify-center rounded-md bg-primary text-[13px] font-bold text-primary-foreground">M</span> Mulverse</Link><Button variant="ghost" size="sm" aria-label={copy.language} onclick={toggleLocale}>{locale === 'en' ? 'AR' : 'EN'}</Button></div>
  <Card class="w-full max-w-[380px] gap-0 rounded-xl border-border bg-card p-6 shadow-[var(--shadow-lg)]">
    <h1 class="m-0 text-base font-semibold tracking-tight">{copy.title}</h1>
    <p class="mt-1 mb-5 text-xs text-muted-foreground">{copy.description}</p>
    {#if done}
      <Button class="mt-2 w-full" href="/login"><Check size={16} /> {copy.continue}</Button>
    {:else}
      <InvitationAcceptanceForm {token} {email} onSubmit={accept} />
    {/if}
    <div class="mt-5 border-t border-border/60 pt-4 text-center text-xs text-muted-foreground"><Link class="font-medium text-foreground" href="/login">{copy.back}</Link></div>
  </Card>
</main>
