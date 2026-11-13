export type SoundEvent = 'hover' | 'press' | 'click' | 'success' | 'error' | 'navigation';
export type SoundOptions = {
    enabled?: boolean;
    volume?: number;
    cooldownMs?: number;
    events?: Partial<Record<SoundEvent, boolean>>;
};
export declare function createSoundSystem(options?: SoundOptions): {
    play: (event: SoundEvent, userInitiated?: boolean) => boolean;
    unlock: () => void;
    setEnabled(value: boolean): void;
    setVolume(value: number): void;
    setCooldown(value: number): void;
    destroy(): void;
};
