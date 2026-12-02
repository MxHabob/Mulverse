<script lang="ts">
  import { onMount } from 'svelte';
  import { ShieldCheck } from '@lucide/svelte';
  import type { MulverseAuth } from '@mulverse/auth';
  import type { MfaSetupResponse, User, UserSession } from '@mulverse/sdk';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import MfaDisableDialog from '#lib/features/settings/mfa-disable-dialog.svelte';
  import MfaSetupDialog from '#lib/features/settings/mfa-setup-dialog.svelte';

  type Props = {
    auth: MulverseAuth;
    user: User | null;
    onNotify?: (message: string, kind?: 'success' | 'error') => void;
  };

  let { auth, user, onNotify }: Props = $props();

  let setupData = $state<MfaSetupResponse | null>(null);
  let setupDialogOpen = $state(false);
  let disableDialogOpen = $state(false);
  let mfaPending = $state(false);
  let sessions = $state<UserSession[]>([]);
  let sessionsLoading = $state(true);

  async function loadSessions(): Promise<void> {
    sessionsLoading = true;
    try {
      sessions = await auth.listSessions();
    } catch {
      sessions = [];
    } finally {
      sessionsLoading = false;
    }
  }

  onMount(() => {
    void loadSessions();
  });

  async function beginMfaSetup(): Promise<void> {
    mfaPending = true;
    try {
      setupData = await auth.setupMfa();
      setupDialogOpen = true;
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Could not start 2FA setup.', 'error');
    } finally {
      mfaPending = false;
    }
  }

  async function confirmMfaEnable(verificationCode: string): Promise<void> {
    await auth.verifyMfaSetup(verificationCode);
    setupData = null;
    onNotify?.('Two-factor authentication enabled.', 'success');
  }

  async function handleDisableMfa(verificationCode: string): Promise<void> {
    await auth.disableMfa(verificationCode);
    onNotify?.('Two-factor authentication disabled.', 'success');
  }

  async function handleRevokeSession(id: string): Promise<void> {
    try {
      await auth.revokeSession(id);
      sessions = sessions.filter((s) => s.id !== id);
      onNotify?.('Session revoked.', 'success');
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Could not revoke session.', 'error');
    }
  }
</script>

<Card class="gap-0 rounded-lg border-border bg-card">
  <CardHeader class="flex flex-row items-center justify-between px-5 pt-5 pb-3">
    <CardTitle class="text-xs font-semibold">Security &amp; 2FA</CardTitle>
    <Badge variant={user?.mfa_enabled ? 'lime' : 'secondary'}>
      {user?.mfa_enabled ? '2FA Enabled' : '2FA Off'}
    </Badge>
  </CardHeader>
  <CardContent class="space-y-4 px-5 pt-1 pb-5">
    <div class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck size={15} />
        <span>TOTP Authenticator App</span>
      </div>
      {#if user?.mfa_enabled}
        <Button
          variant="outline"
          size="sm"
          onclick={() => {
            code = '';
            dialogError = '';
            disableDialogOpen = true;
          }}
        >
          Disable 2FA
        </Button>
      {:else}
        <Button variant="default" size="sm" onclick={beginMfaSetup} loading={mfaPending}>
          Set up 2FA
        </Button>
      {/if}
    </div>

    <div class="border-t border-border pt-3">
      <div class="mb-2 text-[11px] font-medium text-muted-foreground">Active Sessions</div>
      {#if sessionsLoading}
        <div class="h-10 animate-pulse rounded bg-muted"></div>
      {:else if sessions.length === 0}
        <p class="m-0 text-xs text-muted-foreground">No active sessions.</p>
      {:else}
        <div class="divide-y divide-border">
          {#each sessions.slice(0, 5) as session (session.id)}
            <div class="flex items-center justify-between gap-2 py-2 text-xs">
              <div class="min-w-0">
                <div class="truncate font-medium text-foreground">
                  {session.device_info || session.user_agent || 'Web Session'}
                </div>
                <div class="text-[11px] text-muted-foreground">
                  {session.ip_address || 'Unknown IP'}
                </div>
              </div>
              <Button variant="ghost" size="sm" onclick={() => handleRevokeSession(session.id)}>
                Revoke
              </Button>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  </CardContent>
</Card>

<MfaSetupDialog
  bind:open={setupDialogOpen}
  {setupData}
  onVerify={confirmMfaEnable}
  {onNotify}
  onClose={() => {
    setupData = null;
  }}
/>

<MfaDisableDialog bind:open={disableDialogOpen} onDisable={handleDisableMfa} />
