import { observeReducedMotion } from "../effects/motion.js";
import {
  createSoundSystem,
  type SoundEvent,
  type SoundOptions,
} from "../sounds/sound-system.js";

export type InteractionEvent = SoundEvent | "focus";

export type InteractionChannel = "visual" | "motion" | "sound";

export type InteractionDetail = {
  source?: string;
  userInitiated?: boolean;
};

export type InteractionListener = (
  event: InteractionEvent,
  detail: InteractionDetail,
) => void;

export type InteractionOptions = {
  sound?: SoundOptions;
};

export function createInteractionSystem(options: InteractionOptions = {}) {
  const listeners: Record<InteractionChannel, Set<InteractionListener>> = {
    visual: new Set(),
    motion: new Set(),
    sound: new Set(),
  };
  const sounds = createSoundSystem(options.sound);
  let reducedMotion = false;
  const stopObservingMotion = observeReducedMotion((reduced) => {
    reducedMotion = reduced;
  });

  function subscribe(
    channel: InteractionChannel,
    listener: InteractionListener,
  ): () => void {
    listeners[channel].add(listener);
    return () => listeners[channel].delete(listener);
  }

  function emit(event: InteractionEvent, detail: InteractionDetail = {}): void {
    for (const listener of listeners.visual) listener(event, detail);
    if (!reducedMotion) {
      for (const listener of listeners.motion) listener(event, detail);
    }
    for (const listener of listeners.sound) listener(event, detail);
    sounds.play(event, detail.userInitiated);
  }

  return {
    emit,
    subscribe,
    unlockSounds: sounds.unlock,
    setSoundEnabled: sounds.setEnabled,
    setSoundVolume: sounds.setVolume,
    setSoundCooldown: sounds.setCooldown,
    destroy() {
      stopObservingMotion();
      for (const channel of Object.keys(listeners) as InteractionChannel[]) {
        listeners[channel].clear();
      }
      sounds.destroy();
    },
  };
}

export type InteractionSystem = ReturnType<typeof createInteractionSystem>;
