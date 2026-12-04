export { default as InteractionProvider } from "./interaction-provider.svelte";
export {
  createInteractionSystem,
  type InteractionChannel,
  type InteractionDetail,
  type InteractionEvent,
  type InteractionListener,
  type InteractionOptions,
  type InteractionSystem,
} from "./system.js";
export { getInteractionContext, setInteractionContext } from "./context.js";
export { interactionFeedback } from "./feedback.js";
