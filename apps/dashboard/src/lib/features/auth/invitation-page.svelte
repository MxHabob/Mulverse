<script lang="ts">
  import { page } from '$app/state';
  import { Check } from '@lucide/svelte';
  import { acceptInvitation } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Link } from '@mulverse/ui/components/ui/link';
  import MulverseBrand from '#lib/components/mulverse-brand.svelte';
  import { extractErrorMessage } from '#lib/api.js';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import InvitationAcceptanceForm, {
    type AcceptInvitationValues,
  } from '#lib/features/auth/invitation-acceptance-form.svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { getLocale, getTextDirection, setLocale } from '#lib/paraglide/runtime.js';

  let locale = $state(getLocale() as DashboardLocale);
  const token = page.url.searchParams.get('token') ?? '';
  const email = page.url.searchParams.get('email') ?? '';
  let done = $state(false);

  const copy = $derived.by(() => {
    locale;
    return {
      title: done ? m.dashboard_invitation_accepted() : m.dashboard_accept_invitation(),
      description: done ? m.dashboard_invitation_description() : m.dashboard_invitation_details(),
      continue: m.dashboard_continue_to_sign_in(),
      back: m.dashboard_back_to_sign_in(),
      invalidInvitation: m.dashboard_invalid_invitation(),
      invitationError: m.dashboard_invitation_error(),
    };
  });

  function toggleLocale(): void {
    locale = locale === 'en' ? 'ar' : 'en';
    setLocale(locale, { reload: false });
    document.documentElement.lang = locale;
    document.documentElement.dir = getTextDirection(locale);
  }

  async function accept(values: AcceptInvitationValues): Promise<void> {
    try {
      const response = await acceptInvitation({ body: values });
      if (response.error) throw new Error(extractErrorMessage(response.error, copy.invalidInvitation));
      done = true;
    } catch (reason) {
      throw new Error(extractErrorMessage(reason, copy.invitationError));
    }
  }
</script>

<svelte:head>
  <title>{copy.title} · Mulverse</title>
</svelte:head>

<main class="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-8">
  <div class="w-full max-w-[420px] overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-lg)]">
    <div class="px-7 pt-7 pb-6">
      <div class="mb-5 flex flex-col items-center text-center">
        <div class="mb-4 flex items-center justify-center">
          <MulverseBrand variant="full" size="sm" priority />
        </div>
        <h1 class="m-0 text-lg font-semibold tracking-tight text-foreground">{copy.title}</h1>
        <p class="mt-1 mb-0 text-xs text-muted-foreground">{copy.description}</p>
      </div>

      {#if done}
        <Button class="h-9 w-full" href="/login">
          <Check size={15} />
          {copy.continue}
        </Button>
      {:else}
        <InvitationAcceptanceForm {token} {email} onSubmit={accept} />
      {/if}
    </div>

    <div class="flex items-center justify-between border-t border-border/60 bg-muted/20 px-7 py-3 text-xs text-muted-foreground">
      <Link class="font-medium text-primary hover:underline" href="/login">{copy.back}</Link>
      <button type="button" class="text-[11px] font-medium text-foreground hover:underline" onclick={toggleLocale}>
        {locale === 'en' ? 'العربية' : 'English'}
      </button>
    </div>
  </div>
</main>
