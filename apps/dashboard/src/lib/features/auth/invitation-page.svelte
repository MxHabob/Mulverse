<script lang="ts">
import { page } from "$app/state";
import { Check } from "@lucide/svelte";
import { acceptInvitation } from "@mulverse/sdk";
import { Button } from "@mulverse/ui/components/ui/button";
import { Link } from "@mulverse/ui/components/ui/link";
import { extractErrorMessage } from "#lib/api.js";
import InvitationAcceptanceForm, {
  type AcceptInvitationValues,
} from "#lib/features/auth/invitation-acceptance-form.svelte";
import { m } from "#lib/paraglide/messages.js";

const token = page.url.searchParams.get("token") ?? "";
const email = page.url.searchParams.get("email") ?? "";
let done = $state(false);

async function accept(values: AcceptInvitationValues): Promise<void> {
  try {
    const response = await acceptInvitation({ body: values });
    if (response.error)
      throw new Error(
        extractErrorMessage(response.error, m.dashboard_invalid_invitation()),
      );
    done = true;
  } catch (reason) {
    throw new Error(
      extractErrorMessage(reason, m.dashboard_invitation_error()),
    );
  }
}
</script>

<svelte:head>
  <title>{done ? m.dashboard_invitation_accepted() : m.dashboard_accept_invitation()} · Mulverse</title>
</svelte:head>

<div class="mb-7 flex flex-col items-center text-center">
  <h1 class="text-2xl font-semibold tracking-tight text-foreground">
    {done ? m.dashboard_invitation_accepted() : m.dashboard_accept_invitation()}
  </h1>
  <p class="mt-1.5 text-xs text-muted-foreground">
    {done ? m.dashboard_invitation_description() : m.dashboard_invitation_details()}
  </p>
</div>

{#if done}
  <Button class="h-10 w-full gap-2" href="/login">
    <Check size={15} />
    {m.dashboard_continue_to_sign_in()}
  </Button>
{:else}
  <InvitationAcceptanceForm {token} {email} onSubmit={accept} />
{/if}

<p class="mt-6 text-center text-xs text-muted-foreground">
  <Link class="font-medium text-foreground underline underline-offset-4" href="/login">
    {m.dashboard_back_to_sign_in()}
  </Link>
</p>
