import { getContext, setContext } from "svelte";
import type { InteractionSystem } from "./system.js";

const interactionContextKey = Symbol("mulverse-interactions");

export function setInteractionContext(system: InteractionSystem): void {
  setContext(interactionContextKey, system);
}

export function getInteractionContext(): InteractionSystem | undefined {
  return getContext<InteractionSystem | undefined>(interactionContextKey);
}
