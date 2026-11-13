import { type Snippet } from 'svelte';
type Props = {
    children?: Snippet;
    soundEnabled?: boolean;
    soundVolume?: number;
    soundCooldownMs?: number;
};
declare const InteractionProvider: import("svelte").Component<Props, {}, "">;
type InteractionProvider = ReturnType<typeof InteractionProvider>;
export default InteractionProvider;
