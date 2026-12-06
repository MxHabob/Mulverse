<script lang="ts">
  import { Volume2, VolumeX } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Switch } from '@mulverse/ui/components/ui/switch';
  import { getInteractionContext } from '@mulverse/ui/interactions';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import {
    setSoundEnabled,
    setSoundVolume,
    uiPreferences,
  } from '#lib/core/ui-preferences.svelte.js';
  import { m } from '#lib/paraglide/messages.js';

  type Props = {
    darkTheme: boolean;
    locale: DashboardLocale;
    syncing: boolean;
    currentPage: string;
    onToggleTheme: () => void;
    onSync: () => void;
  };

  let { darkTheme, locale, syncing, currentPage, onToggleTheme, onSync }: Props = $props();
  const interactions = getInteractionContext();

  const copy = $derived.by(() => {
    locale;
    return {
      title: m.dashboard_workspace_preferences(),
      appearance: m.dashboard_appearance(),
      darkMode: m.dashboard_dark_mode(),
      lightMode: m.dashboard_light_mode(),
      platformConnection: m.dashboard_platform_connection(),
      checkConnection: m.dashboard_check_connection(),
      currentPage: m.dashboard_current_page(),
      interactiveSounds: m.dashboard_interactive_sounds(),
      interactiveSoundsHint: m.dashboard_interactive_sounds_hint(),
      soundVolume: m.dashboard_sound_volume(),
      testSound: m.dashboard_test_sound(),
    };
  });

  function handleSoundToggle(checked: boolean): void {
    setSoundEnabled(checked);
    if (checked) {
      interactions?.setSoundEnabled(true);
      interactions?.unlockSounds();
      interactions?.emit('success', { source: 'settings', userInitiated: true });
    }
  }

  function handleVolumeInput(event: Event): void {
    const target = event.currentTarget as HTMLInputElement;
    const volume = Number(target.value) / 100;
    setSoundVolume(volume);
    interactions?.setSoundVolume(volume);
  }

  function testInteractiveSound(): void {
    interactions?.unlockSounds();
    interactions?.emit('click', { source: 'settings-test', userInitiated: true });
  }
</script>

<Card class="gap-0 overflow-hidden rounded-lg border-border bg-card">
  <CardHeader class="px-4 pt-4 pb-[9px]"><CardTitle class="text-xs font-semibold">{copy.title}</CardTitle></CardHeader>
  <CardContent class="px-4 pt-2 pb-4">
    <div class="flex items-center justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground">
      <span>{copy.appearance}</span>
      <Button variant="outline" size="sm" aria-pressed={darkTheme} onclick={onToggleTheme}>{darkTheme ? copy.darkMode : copy.lightMode}</Button>
    </div>
    <div class="flex items-center justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground">
      <div class="flex flex-col gap-0.5">
        <span class="flex items-center gap-1.5 text-xs font-medium text-foreground">
          {#if uiPreferences.soundEnabled}
            <Volume2 size={13} />
          {:else}
            <VolumeX size={13} />
          {/if}
          {copy.interactiveSounds}
        </span>
        <span class="text-[11px] text-muted-foreground">{copy.interactiveSoundsHint}</span>
      </div>
      <Switch
        checked={uiPreferences.soundEnabled}
        onCheckedChange={handleSoundToggle}
        aria-label={copy.interactiveSounds}
      />
    </div>
    {#if uiPreferences.soundEnabled}
      <div class="flex flex-wrap items-center justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground">
        <span class="text-xs">{copy.soundVolume} ({Math.round(uiPreferences.soundVolume * 100)}%)</span>
        <div class="flex items-center gap-2.5">
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={Math.round(uiPreferences.soundVolume * 100)}
            oninput={handleVolumeInput}
            aria-label={copy.soundVolume}
            class="h-1.5 w-28 cursor-pointer accent-primary"
          />
          <Button variant="outline" size="sm" onclick={testInteractiveSound}>
            {copy.testSound}
          </Button>
        </div>
      </div>
    {/if}
    <div class="flex items-center justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground">
      <span>{copy.platformConnection}</span>
      <Button variant="outline" size="sm" loading={syncing} onclick={onSync}>{copy.checkConnection}</Button>
    </div>
    <div class="flex items-center justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground">
      <span>{copy.currentPage}</span>
      <span class="text-end text-foreground">{currentPage}</span>
    </div>
  </CardContent>
</Card>
