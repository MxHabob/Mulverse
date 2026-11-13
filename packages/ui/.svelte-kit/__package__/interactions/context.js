import { getContext, setContext } from 'svelte';
const interactionContextKey = Symbol('mulverse-interactions');
export function setInteractionContext(system) {
    setContext(interactionContextKey, system);
}
export function getInteractionContext() {
    return getContext(interactionContextKey);
}
