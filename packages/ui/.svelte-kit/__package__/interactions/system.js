import { observeReducedMotion } from '../effects/motion.js';
import { createSoundSystem } from '../sounds/sound-system.js';
export function createInteractionSystem(options = {}) {
    const listeners = {
        visual: new Set(),
        motion: new Set(),
        sound: new Set()
    };
    const sounds = createSoundSystem(options.sound);
    let reducedMotion = false;
    const stopObservingMotion = observeReducedMotion((reduced) => {
        reducedMotion = reduced;
    });
    function subscribe(channel, listener) {
        listeners[channel].add(listener);
        return () => listeners[channel].delete(listener);
    }
    function emit(event, detail = {}) {
        for (const listener of listeners.visual)
            listener(event, detail);
        if (!reducedMotion) {
            for (const listener of listeners.motion)
                listener(event, detail);
        }
        for (const listener of listeners.sound)
            listener(event, detail);
        if (event !== 'focus')
            sounds.play(event, detail.userInitiated);
    }
    return {
        emit,
        subscribe,
        setSoundEnabled: sounds.setEnabled,
        setSoundVolume: sounds.setVolume,
        setSoundCooldown: sounds.setCooldown,
        destroy() {
            stopObservingMotion();
            for (const channel of Object.keys(listeners)) {
                listeners[channel].clear();
            }
            sounds.destroy();
        }
    };
}
