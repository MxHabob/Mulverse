const SOUND_ENABLED_KEY = "mulverse_ui_sound_enabled";
const SOUND_VOLUME_KEY = "mulverse_ui_sound_volume";

function readBoolean(key: string, fallback: boolean): boolean {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : raw === "true";
  } catch {
    return fallback;
  }
}

function readVolume(key: string, fallback: number): number {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = Number(raw);
    return Number.isFinite(parsed)
      ? Math.min(1, Math.max(0, parsed))
      : fallback;
  } catch {
    return fallback;
  }
}

export const uiPreferences = $state({
  soundEnabled: readBoolean(SOUND_ENABLED_KEY, false),
  soundVolume: readVolume(SOUND_VOLUME_KEY, 0.65),
});

export function setSoundEnabled(enabled: boolean): void {
  uiPreferences.soundEnabled = enabled;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SOUND_ENABLED_KEY, String(enabled));
    } catch {
      // Ignore storage quota or private browsing failures.
    }
  }
}

export function setSoundVolume(volume: number): void {
  const clamped = Math.min(1, Math.max(0, volume));
  uiPreferences.soundVolume = clamped;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SOUND_VOLUME_KEY, String(clamped));
    } catch {
      // Ignore storage quota or private browsing failures.
    }
  }
}
