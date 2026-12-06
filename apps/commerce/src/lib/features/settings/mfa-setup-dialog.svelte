<script lang="ts">
  import { Check, Copy } from '@lucide/svelte';
  import type { MfaSetupResponse } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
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
    open?: boolean;
    setupData: MfaSetupResponse | null;
    onVerify: (code: string) => Promise<void>;
    onNotify?: (message: string, kind?: 'success' | 'error') => void;
    onClose?: () => void;
  };

  let {
    open = $bindable(false),
    setupData,
    onVerify,
    onNotify,
    onClose,
  }: Props = $props();

  let code = $state('');
  let copiedSecret = $state(false);
  let pending = $state(false);
  let error = $state('');

  const qrSvg = $derived(setupData ? generateQrSvgPath(setupData.otpauth_uri) : null);

  $effect(() => {
    if (open) {
      code = '';
      copiedSecret = false;
      error = '';
    }
  });

  async function copySecret(): Promise<void> {
    if (!setupData) return;
    try {
      await navigator.clipboard.writeText(setupData.secret);
      copiedSecret = true;
      window.setTimeout(() => {
        copiedSecret = false;
      }, 2000);
    } catch {
      onNotify?.('Could not copy secret.', 'error');
    }
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (pending) return;
    error = '';
    pending = true;
    try {
      await onVerify(code);
      open = false;
      code = '';
      onClose?.();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Invalid verification code.';
    } finally {
      pending = false;
    }
  }
</script>

<Dialog
  bind:open
  onOpenChange={(isOpen) => {
    if (!isOpen) onClose?.();
  }}
>
  <DialogContent class="max-w-[400px]">
    <DialogHeader>
      <DialogTitle>Set up two-factor authentication</DialogTitle>
      <DialogDescription>
        Scan this QR code with your authenticator app (Google Authenticator, Authy, 1Password), then enter the 6-digit code below.
      </DialogDescription>
    </DialogHeader>

    {#if setupData && qrSvg}
      <form class="space-y-4" onsubmit={submit}>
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

        {#if error}
          <p class="m-0 text-xs text-destructive" role="alert">{error}</p>
        {/if}

        <DialogFooter>
          <Button type="button" variant="outline" size="sm" disabled={pending} onclick={() => (open = false)}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={pending}>
            Enable 2FA
          </Button>
        </DialogFooter>
      </form>
    {/if}
  </DialogContent>
</Dialog>
