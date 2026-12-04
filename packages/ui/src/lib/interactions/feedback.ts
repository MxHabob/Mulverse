import type { InteractionSystem } from "./system.js";

type FeedbackOptions = {
  system?: InteractionSystem;
  source: string;
  destination: "click" | "navigation";
};

export function interactionFeedback(
  node: HTMLElement,
  initialOptions: FeedbackOptions,
) {
  let options = initialOptions;
  const isDisabled = () =>
    node.hasAttribute("disabled") ||
    node.getAttribute("aria-disabled") === "true";
  const emit = (
    event: "hover" | "press" | "focus" | "click" | "navigation",
    userInitiated = false,
  ) => {
    if (!isDisabled()) {
      options.system?.emit(event, { source: options.source, userInitiated });
    }
  };
  const onPointerEnter = (event: PointerEvent) => {
    if (event.pointerType === "mouse") emit("hover");
  };
  const onPointerDown = () => emit("press", true);
  const onFocus = () => {
    if (node.matches(":focus-visible")) emit("focus");
  };
  const onClick = () => emit(options.destination, true);

  node.addEventListener("pointerenter", onPointerEnter);
  node.addEventListener("pointerdown", onPointerDown);
  node.addEventListener("focus", onFocus);
  node.addEventListener("click", onClick);

  return {
    update(nextOptions: FeedbackOptions) {
      options = nextOptions;
    },
    destroy() {
      node.removeEventListener("pointerenter", onPointerEnter);
      node.removeEventListener("pointerdown", onPointerDown);
      node.removeEventListener("focus", onFocus);
      node.removeEventListener("click", onClick);
    },
  };
}
