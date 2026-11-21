<script lang="ts">
  import { page } from '$app/state';
  import { Check, KeyRound } from '@lucide/svelte';
  import { acceptInvitation } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Card } from '@mulverse/ui/components/ui/card';
  import { Label } from '@mulverse/ui/components/ui/label';
  import { Link } from '@mulverse/ui/components/ui/link';
  import { extractErrorMessage } from '#lib/api.js';
  import { m } from '#lib/paraglide/messages.js';
  import { getLocale, getTextDirection, setLocale } from '#lib/paraglide/runtime.js';
  import type { DashboardLocale } from '#lib/dashboard-context.js';

  let locale = $state(getLocale() as DashboardLocale);
  let token = $state(page.url.searchParams.get('token') ?? '');
  let userId = $state(page.url.searchParams.get('user_id') ?? '');
  let error = $state('');
  let done = $state(false);
  let pending = $state(false);
  const copy = $derived.by(() => {
    locale;
    return {
      title: done ? m.dashboard_invitation_accepted() : m.dashboard_accept_invitation(),
      description: done ? m.dashboard_invitation_description() : m.dashboard_invitation_details(),
      workspaceAccess: m.dashboard_workspace_access(),
      token: m.dashboard_invitation_token(),
      assignedUserId: m.dashboard_assigned_user_id(),
      activate: m.dashboard_activate_account(),
      validating: m.dashboard_validating_invitation(),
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

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    pending = true;
    error = '';
    try {
      const response = await acceptInvitation({ body: { token: token.trim(), user_id: userId.trim() } });
      if (response.error) throw new Error(extractErrorMessage(response.error, copy.invalidInvitation));
      done = true;
    } catch (reason) {
      error = extractErrorMessage(reason, copy.invitationError);
    } finally {
      pending = false;
    }
  }
</script>

<svelte:head><title>{copy.title} · Mulverse</title></svelte:head>

<main class="relative flex min-h-screen flex-col items-center justify-center bg-background p-[26px]">
  <div class="absolute inset-x-8 top-7 flex items-center justify-between max-[420px]:inset-x-5"><Link class="flex items-center gap-[9px] text-[13px] font-semibold no-underline hover:no-underline" href="/login" variant="secondary"><span class="inline-flex size-[27px] items-center justify-center rounded-md bg-primary text-[13px] font-bold text-primary-foreground">M</span> Mulverse</Link><Button variant="ghost" size="sm" aria-label={copy.language} onclick={toggleLocale}>{locale === 'en' ? 'AR' : 'EN'}</Button></div>
  <Card class="w-full max-w-[390px] gap-0 p-[29px] shadow-[var(--shadow-sm)] max-[420px]:px-[19px] max-[420px]:py-[23px]">
    <div class="text-[9px] font-semibold tracking-[0.1em] text-primary">{done ? copy.workspaceAccess : copy.platform}</div>
    <h1 class="mt-2.5 mb-[5px] text-[21px] font-semibold tracking-[-0.035em] rtl:tracking-normal">{copy.title}</h1>
    <p class="mt-0 mb-[22px] text-[11px] text-muted-foreground">{copy.description}</p>
    {#if error}<div class="mb-3 rounded-md border border-destructive/25 bg-destructive/5 px-2.5 py-[9px] text-[11px] leading-[1.45] text-destructive" role="alert">{error}</div>{/if}
    {#if done}
      <Button class="mt-[10px] w-full" href="/login"><Check size={16} /> {copy.continue}</Button>
    {:else}
      <form class="grid gap-2" onsubmit={submit}>
        <Label class="mt-[5px] block text-[11px] font-medium text-foreground" for="invite-token">{copy.token}</Label>
        <div class="relative flex items-center"><KeyRound class="absolute start-[10px] z-[1] text-muted-foreground" size={15} /><Input class="ps-[33px]" id="invite-token" required bind:value={token} placeholder={copy.token} /></div>
        <Label class="mt-[5px] block text-[11px] font-medium text-foreground" for="user-id">{copy.assignedUserId}</Label>
        <Input id="user-id" required bind:value={userId} placeholder={copy.assignedUserId} />
        <Button class="mt-[10px] w-full" type="submit" loading={pending} loadingLabel={copy.validating}>{copy.activate}</Button>
      </form>
    {/if}
    <div class="mt-5 border-t border-border pt-[15px] text-center text-[10px] text-muted-foreground"><Link class="font-medium" href="/login">{copy.back}</Link></div>
  </Card>
  <footer class="absolute bottom-5 text-[9px] text-muted-foreground">© {new Date().getFullYear()} Mulverse <span class="px-[5px]">·</span> {copy.footer}</footer>
</main>
