<script lang="ts">
import { createMutation, useQueryClient } from "@tanstack/svelte-query";
import { Pencil } from "@lucide/svelte";
import type { User } from "@mulverse/sdk";
import { Button } from "@mulverse/ui/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@mulverse/ui/components/ui/card";
import { Input } from "@mulverse/ui/components/ui/input";
import { Label } from "@mulverse/ui/components/ui/label";
import { getContext } from "svelte";
import UnsavedChangesBar from "#lib/components/unsaved-changes-bar.svelte";
import { updateSessionUser } from "#lib/core/auth.js";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
  type DashboardLocale,
} from "#lib/core/dashboard-context.js";
import { m } from "#lib/paraglide/messages.js";
import { updateCurrentUserMutationOptions } from "#lib/queries.js";

type Props = {
  user: User | null;
  locale: DashboardLocale;
  onToggleLocale: () => void;
  onLogout: () => void;
};

let { user, locale, onToggleLocale, onLogout }: Props = $props();
const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
const queryClient = useQueryClient();
const updateProfileMutation = createMutation(() =>
  updateCurrentUserMutationOptions(queryClient),
);

let editing = $state(false);
let firstName = $state("");
let lastName = $state("");
let displayName = $state("");
let formError = $state("");

const hasProfileChanges = $derived(
  editing &&
    (firstName !== (user?.first_name ?? "") ||
      lastName !== (user?.last_name ?? "") ||
      displayName !== (user?.display_name ?? "")),
);

function startEdit(): void {
  firstName = user?.first_name ?? "";
  lastName = user?.last_name ?? "";
  displayName = user?.display_name ?? "";
  formError = "";
  editing = true;
}

async function saveProfile(event?: SubmitEvent): Promise<void> {
  event?.preventDefault();
  formError = "";
  try {
    const updated = await updateProfileMutation.mutateAsync({
      first_name: firstName.trim() || null,
      last_name: lastName.trim() || null,
      display_name: displayName.trim() || null,
    });
    updateSessionUser(updated);
    editing = false;
    dashboard.notify(m.dashboard_profile_updated(), "success");
  } catch (reason) {
    formError =
      reason instanceof Error ? reason.message : m.dashboard_action_failed();
  }
}

const copy = $derived.by(() => {
  locale;
  return {
    personalProfile: m.dashboard_personal_profile(),
    workspaceMember: m.dashboard_workspace_member(),
    emailUnavailable: m.dashboard_email_unavailable(),
    accountId: m.dashboard_account_id(),
    language: m.dashboard_locale(),
    session: m.dashboard_session(),
    signOut: m.dashboard_sign_out(),
    selectedLanguage:
      locale === "en" ? m.language_english() : m.language_arabic(),
    nextLanguage: locale === "en" ? m.language_arabic() : m.language_english(),
  };
});
</script>

<Card class="gap-0 overflow-hidden rounded-lg border-border bg-card">
  <CardHeader class="flex flex-row items-center justify-between px-4 pt-4 pb-2">
    <CardTitle class="text-xs font-semibold">{copy.personalProfile}</CardTitle>
    {#if user && !editing}
      <Button variant="ghost" size="sm" onclick={startEdit}>
        <Pencil size={13} />
        {m.dashboard_edit_profile()}
      </Button>
    {/if}
  </CardHeader>
  <CardContent class="px-4 pt-2 pb-4">
    {#if editing}
      <form class="flex flex-col gap-3 pb-3" onsubmit={saveProfile}>
        <div class="grid grid-cols-2 gap-2.5 max-[480px]:grid-cols-1">
          <div class="flex flex-col gap-1">
            <Label for="profile-first" class="text-[11px]">{m.dashboard_first_name()}</Label>
            <Input id="profile-first" bind:value={firstName} required />
          </div>
          <div class="flex flex-col gap-1">
            <Label for="profile-last" class="text-[11px]">{m.dashboard_last_name()}</Label>
            <Input id="profile-last" bind:value={lastName} required />
          </div>
        </div>
        <div class="flex flex-col gap-1">
          <Label for="profile-display" class="text-[11px]">{m.dashboard_display_name()}</Label>
          <Input id="profile-display" bind:value={displayName} />
        </div>
        {#if formError}
          <p class="m-0 text-xs text-destructive" role="alert">{formError}</p>
        {/if}
        <div class="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onclick={() => editing = false}>
            {m.dashboard_cancel()}
          </Button>
          <Button type="submit" size="sm" loading={updateProfileMutation.isPending}>
            {m.dashboard_save_changes()}
          </Button>
        </div>
      </form>
    {:else}
      <div class="flex items-center gap-3 pt-2 pb-3.5">
        <span class="grid size-9 place-items-center rounded-full border border-border bg-accent text-xs font-semibold text-primary">
          {(user?.first_name || user?.email || 'U').slice(0, 1).toUpperCase()}
        </span>
        <div>
          <strong class="text-xs font-semibold">
            {user?.display_name || [user?.first_name, user?.last_name].filter(Boolean).join(' ') || copy.workspaceMember}
          </strong>
          <p class="mt-0.5 mb-0 text-[11px] text-muted-foreground">{user?.email || copy.emailUnavailable}</p>
        </div>
      </div>
    {/if}
    <div class="flex justify-between gap-3.5 border-t border-border py-2.5 text-[11px] text-muted-foreground">
      <span>{copy.accountId}</span>
      <code class="max-w-[58%] overflow-hidden text-ellipsis text-muted-foreground">{user?.id || '—'}</code>
    </div>
    <div class="flex justify-between gap-3.5 border-t border-border py-2.5 text-[11px] text-muted-foreground">
      <span>{copy.language}</span>
      <div class="flex items-center gap-2 text-foreground">
        <span>{copy.selectedLanguage}</span>
        <Button variant="outline" size="sm" onclick={onToggleLocale}>{copy.nextLanguage}</Button>
      </div>
    </div>
    <div class="flex justify-between gap-3.5 border-t border-border py-2.5 text-[11px] text-muted-foreground">
      <span>{copy.session}</span>
      <Button variant="outline" size="sm" onclick={onLogout}>{copy.signOut}</Button>
    </div>
  </CardContent>
</Card>

<UnsavedChangesBar
  open={hasProfileChanges}
  saving={updateProfileMutation.isPending}
  onReset={startEdit}
  onSave={() => void saveProfile()}
/>
