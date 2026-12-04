<script lang="ts">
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

  type Props = {
    open?: boolean;
    onDisable: (code: string) => Promise<void>;
  };

  let { open = $bindable(false), onDisable }: Props = $props();

  let code = $state('');
  let pending = $state(false);
  let error = $state('');

  $effect(() => {
    if (open) {
      code = '';
      error = '';
    }
  });

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (pending) return;
    error = '';
    pending = true;
    try {
      await onDisable(code);
      open = false;
      code = '';
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Invalid verification code.';
    } finally {
      pending = false;
    }
  }
</script>

<Dialog bind:open>
  <DialogContent class="max-w-[380px]">
    <DialogHeader>
      <DialogTitle>Disable two-factor authentication</DialogTitle>
      <DialogDescription>
        Enter the current 6-digit code from your authenticator app to confirm disabling 2FA.
      </DialogDescription>
    </DialogHeader>
    <form class="space-y-4" onsubmit={submit}>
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
      {#if error}
        <p class="m-0 text-xs text-destructive" role="alert">{error}</p>
      {/if}
      <DialogFooter>
        <Button type="button" variant="outline" size="sm" disabled={pending} onclick={() => (open = false)}>
          Cancel
        </Button>
        <Button type="submit" variant="destructive" size="sm" loading={pending}>
          Disable 2FA
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
