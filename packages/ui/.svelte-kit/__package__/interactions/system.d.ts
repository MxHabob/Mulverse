import { type SoundEvent, type SoundOptions } from '../sounds/sound-system.js';
export type InteractionEvent = SoundEvent | 'focus';
export type InteractionChannel = 'visual' | 'motion' | 'sound';
export type InteractionDetail = {
    source?: string;
    userInitiated?: boolean;
};
export type InteractionListener = (event: InteractionEvent, detail: InteractionDetail) => void;
export type InteractionOptions = {
    sound?: SoundOptions;
};
export declare function createInteractionSystem(options?: InteractionOptions): {
    emit: (event: InteractionEvent, detail?: InteractionDetail) => void;
    subscribe: (channel: InteractionChannel, listener: InteractionListener) => () => void;
    setSoundEnabled: (value: boolean) => void;
    setSoundVolume: (value: number) => void;
    setSoundCooldown: (value: number) => void;
    destroy(): void;
};
export type InteractionSystem = ReturnType<typeof createInteractionSystem>;
