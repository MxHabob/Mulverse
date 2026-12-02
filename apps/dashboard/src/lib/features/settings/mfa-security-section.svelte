<script lang="ts">
  import { onMount } from 'svelte';
  import { Copy, Check, ShieldCheck } from '@lucide/svelte';
  import type { MulverseAuth } from '@mulverse/auth';
  import type { MfaSetupResponse, User, UserSession } from '@mulverse/sdk';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
  } from '@mulverse/ui/components/ui/dialog';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import { generateQrSvgPath } from '#lib/shared/qr-code.js';

  type Props = {
    auth: MulverseAuth;
    user: User | null;
    onNotify?: (message: string, kind?: 'success' | 'error') => void;
  };

  let { auth, user, onNotify }: Props = $props();

  let setupData = $state<MfaSetupResponse | null>(null);
  let setupDialogOpen = $state(false);
  let disableDialogOpen = $state(false);
  let code = $state('');
  let copiedSecret = $state(false);
  let mfaPending = $state(false);
  let dialogError = $state('');
  let sessions = $state<UserSession[]>([]);
  let sessionsLoading = $state(true);

  const qrSvg = $derived(setupData ? generateQrSvgPath(setupData.otpauth_uri) : null);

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
    dialogError = '';
    try {
      setupData = await auth.setupMfa();
      code = '';
      copiedSecret = false;
      setupDialogOpen = true;
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Could not start 2FA setup.', 'error');
    } finally {
      mfaPending = false;
    }
  }

  async function copySecret(): Promise<void> {
    if (!setupData) return;
    try {
      await navigator.clipboard.writeText(setupData.secret);
      copiedSecret = true;
      setTimeout(() => (copiedSecret = false), 2000);
    } catch {
      onNotify?.('Could not copy secret.', 'error');
    }
  }

  async function confirmMfaEnable(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    dialogError = '';
    mfaPending = true;
    try {
      await auth.verifyMfaSetup(code);
      setupDialogOpen = false;
      setupData = null;
      code = '';
      onNotify?.('Two-factor authentication enabled.', 'success');
    } catch (err) {
      dialogError = err instanceof Error ? err.message : 'Invalid verification code.';
    } finally {
      mfaPending = false;
    }
  }

  async function handleDisableMfa(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    dialogError = '';
    mfaPending = true;
    try {
      await auth.disableMfa(code);
      disableDialogOpen = false;
      code = '';
      onNotify?.('Two-factor authentication disabled.', 'success');
    } catch (err) {
      dialogError = err instanceof Error ? err.message : 'Invalid verification code.';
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

<Dialog bind:open={setupDialogOpen}>
  <DialogContent class="max-w-[400px]">
    <DialogHeader>
      <DialogTitle>Set up two-factor authentication</DialogTitle>
      <DialogDescription>
        Scan this QR code with your authenticator app (Google Authenticator, Authy, 1Password), then enter the 6-digit code below.
      </DialogDescription>
    </DialogHeader>

    {#if setupData && qrSvg}
      <form class="space-y-4" onsubmit={confirmMfaEnable}>
        <div class="flex justify-center">
          <div class="rounded-xl border border-border bg-white p-3">
            <svg
              width="176"
              height="176"
              viewBox={`0 0 ${qrSvg.size} ${qrSvg.size}`}
              shape-rendering="crispEdges"
              aria-label="2FA QR Code"
            >
              <rect width={qrSvg.size} height={qrSvg.size} fill="#ffffff" />
              <path d={qrSvg.path} fill="#000000" />
            </svg>
          </div>
        </div>

        <div class="space-y-1.5">
          <Label class="text-[11px] text-muted-foreground">Or enter this key manually</Label>
          <div class="flex items-center gap-2">
            <code class="flex-1 truncate rounded-md border border-border bg-muted/50 px-2.5 py-1.5 font-mono text-xs select-all">
              {setupData.secret}
            </code>
            <Button type="button" variant="outline" size="icon-sm" aria-label="Copy secret" onclick={copySecret}>
              {#if copiedSecret}<Check size={14} />{:else}<Copy size={14} />{/if}
            </Button>
          </div>
        </div>

        <div class="space-y-1.5">
          <Label for="verify-mfa-code" class="text-xs font-medium">6-digit verification code</Label>
          <Input
            id="verify-mfa-code"
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength={6}
            placeholder="000000"
            class="h-10 text-center font-mono text-base tracking-[0.25em]"
            bind:value={code}
            required
          />
        </div>

        {#if dialogError}
          <p class="m-0 text-xs text-destructive" role="alert">{dialogError}</p>
        {/if}

        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onclick={() => setupDialogOpen = false}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={mfaPending}>
            Enable 2FA
          </Button>
        </DialogFooter>
      </form>
    {/if}
  </DialogContent>
</Dialog>

<Dialog bind:open={disableDialogOpen}>
  <DialogContent class="max-w-[380px]">
    <DialogHeader>
      <DialogTitle>Disable two-factor authentication</DialogTitle>
      <DialogDescription>
        Enter the current 6-digit code from your authenticator app to confirm disabling 2FA.
      </DialogDescription>
    </DialogHeader>
    <form class="space-y-4" onsubmit={handleDisableMfa}>
      <div class="space-y-1.5">
        <Label for="disable-mfa-code" class="text-xs font-medium">Authentication code</Label>
        <Input
          id="disable-mfa-code"
          inputmode="numeric"
          autocomplete="one-time-code"
          maxlength={6}
          placeholder="000000"
          class="h-10 text-center font-mono text-base tracking-[0.25em]"
          bind:value={code}
          required
        />
      </div>
      {#if dialogError}
        <p class="m-0 text-xs text-destructive" role="alert">{dialogError}</p>
      {/if}
      <DialogFooter>
        <Button type="button" variant="outline" size="sm" onclick={() => disableDialogOpen = false}>
          Cancel
        </Button>
        <Button type="submit" variant="destructive" size="sm" loading={mfaPending}>
          Disable 2FA
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
