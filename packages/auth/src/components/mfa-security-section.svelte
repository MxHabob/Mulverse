<script lang="ts">
  import { onMount } from 'svelte';
  import type { MfaSetupResponse, User, UserSession } from '@mulverse/sdk';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import type { MulverseAuth } from '../store.js';

  type Props = {
    auth: MulverseAuth;
    user: User | null;
    onNotify?: (message: string, kind?: 'success' | 'error') => void;
  };

  let { auth, user, onNotify }: Props = $props();

  let setupData = $state<MfaSetupResponse | null>(null);
  let code = $state('');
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
      code = '';
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Could not start 2FA setup.', 'error');
    } finally {
      mfaPending = false;
    }
  }

  async function confirmMfaEnable(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    mfaPending = true;
    try {
      await auth.verifyMfaSetup(code);
      setupData = null;
      code = '';
      onNotify?.('Two-factor authentication enabled.', 'success');
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Invalid verification code.', 'error');
    } finally {
      mfaPending = false;
    }
  }

  async function handleDisableMfa(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    mfaPending = true;
    try {
      await auth.disableMfa(code);
      code = '';
      onNotify?.('Two-factor authentication disabled.', 'success');
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Invalid verification code.', 'error');
    } finally {
      mfaPending = false;
    }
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
    {#if user?.mfa_enabled}
      <form class="flex items-end gap-2" onsubmit={handleDisableMfa}>
        <div class="flex-1 space-y-1">
          <Label for="disable-mfa-code" class="text-[11px] text-muted-foreground">
            Enter 6-digit code to disable 2FA
          </Label>
          <Input
            id="disable-mfa-code"
            inputmode="numeric"
            maxlength={6}
            placeholder="000000"
            class="font-mono"
            bind:value={code}
            required
          />
        </div>
        <Button type="submit" variant="destructive" size="sm" loading={mfaPending}>
          Disable 2FA
        </Button>
      </form>
    {:else if setupData}
      <form class="space-y-3 rounded-md border border-border bg-muted/40 p-3.5" onsubmit={confirmMfaEnable}>
        <div class="space-y-1">
          <div class="text-[11px] font-medium text-foreground">Authenticator Secret</div>
          <code class="block rounded bg-background px-2.5 py-1.5 font-mono text-xs select-all">
            {setupData.secret}
          </code>
        </div>
        <div class="flex items-end gap-2">
          <div class="flex-1 space-y-1">
            <Label for="verify-mfa-code" class="text-[11px]">Verification code</Label>
            <Input
              id="verify-mfa-code"
              inputmode="numeric"
              maxlength={6}
              placeholder="000000"
              class="font-mono"
              bind:value={code}
              required
            />
          </div>
          <Button type="submit" size="sm" loading={mfaPending}>Enable</Button>
          <Button type="button" variant="ghost" size="sm" onclick={() => setupData = null}>Cancel</Button>
        </div>
      </form>
    {:else}
      <div class="flex items-center justify-between gap-3">
        <span class="text-xs text-muted-foreground">TOTP Authenticator App</span>
        <Button variant="outline" size="sm" onclick={beginMfaSetup} loading={mfaPending}>
          Set up 2FA
        </Button>
      </div>
    {/if}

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
