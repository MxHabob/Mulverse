export type SoundEvent =
  | "hover"
  | "focus"
  | "press"
  | "click"
  | "success"
  | "error"
  | "navigation";

export type SoundOptions = {
  enabled?: boolean;
  volume?: number;
  cooldownMs?: number;
  events?: Partial<Record<SoundEvent, boolean>>;
};

const soundProfiles: Record<
  SoundEvent,
  {
    frequency: number;
    endFrequency?: number;
    gain?: number;
    duration: number;
    waveform: OscillatorType;
  }
> = {
  hover: {
    frequency: 720,
    endFrequency: 860,
    gain: 0.95,
    duration: 0.045,
    waveform: "sine",
  },
  focus: { frequency: 720, duration: 0.04, waveform: "sine" },
  press: { frequency: 260, duration: 0.04, waveform: "sine" },
  click: { frequency: 560, duration: 0.06, waveform: "triangle" },
  success: { frequency: 740, duration: 0.09, waveform: "triangle" },
  error: { frequency: 190, duration: 0.11, waveform: "triangle" },
  navigation: { frequency: 480, duration: 0.07, waveform: "sine" },
};

const defaultEventSettings: Record<SoundEvent, boolean> = {
  hover: true,
  focus: true,
  press: false,
  click: true,
  success: true,
  error: true,
  navigation: true,
};

function clampVolume(volume: number): number {
  return Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0;
}

export function createSoundSystem(options: SoundOptions = {}) {
  let enabled = options.enabled ?? false;
  let volume = clampVolume(options.volume ?? 0.65);
  let cooldownMs = Math.max(0, options.cooldownMs ?? 120);
  const eventSettings = { ...defaultEventSettings, ...options.events };
  const lastPlayedAt = new Map<SoundEvent, number>();
  let context: AudioContext | undefined;

  function unlock(): void {
    if (
      typeof window === "undefined" ||
      typeof window.AudioContext === "undefined"
    )
      return;

    context ??= new window.AudioContext();
    if (context.state === "suspended") {
      void context.resume().catch((error: unknown) => {
        console.error("Unable to resume the UI sound context.", error);
      });
    }
  }

  function play(event: SoundEvent, userInitiated = false): boolean {
    if (!enabled || !eventSettings[event] || volume === 0) return false;
    if (userInitiated) unlock();
    if (!context || context.state === "closed") return false;

    const now = performance.now();
    const lastPlayed = lastPlayedAt.get(event) ?? Number.NEGATIVE_INFINITY;
    if (now - lastPlayed < cooldownMs) return false;
    lastPlayedAt.set(event, now);

    const profile = soundProfiles[event];
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const startAt = context.currentTime;
    const peak = volume * 0.35 * (profile.gain ?? 1);

    oscillator.type = profile.waveform;
    oscillator.frequency.setValueAtTime(profile.frequency, startAt);
    if (profile.endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(
        profile.endFrequency,
        startAt + profile.duration,
      );
    }
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(peak, 0.0002),
      startAt + 0.006,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + profile.duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + profile.duration);

    return true;
  }

  return {
    play,
    unlock,
    setEnabled(value: boolean) {
      enabled = value;
    },
    setVolume(value: number) {
      volume = clampVolume(value);
    },
    setCooldown(value: number) {
      cooldownMs = Math.max(0, value);
    },
    destroy() {
      if (context && context.state !== "closed") {
        void context.close().catch((error: unknown) => {
          console.error("Unable to close the UI sound context.", error);
        });
      }
      context = undefined;
      lastPlayedAt.clear();
    },
  };
}
