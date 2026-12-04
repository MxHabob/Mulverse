import { describe, expect, it, vi } from "vitest";
import { interactionFeedback } from "../src/lib/interactions/feedback.js";
import {
  createInteractionSystem,
  type InteractionEvent,
} from "../src/lib/interactions/system.js";

function pointerEnter(pointerType: string): Event {
  const event = new Event("pointerenter");
  Object.defineProperty(event, "pointerType", { value: pointerType });
  return event;
}

describe("interaction feedback", () => {
  it("plays hover feedback for mouse pointers and navigation feedback on activation", () => {
    const system = createInteractionSystem({ sound: { enabled: false } });
    const events: InteractionEvent[] = [];
    system.subscribe("visual", (event) => events.push(event));
    const node = document.createElement("a");
    const action = interactionFeedback(node, {
      system,
      source: "link",
      destination: "navigation",
    });

    node.dispatchEvent(pointerEnter("touch"));
    node.dispatchEvent(pointerEnter("mouse"));
    node.click();

    expect(events).toEqual(["hover", "navigation"]);

    action.destroy();
    system.destroy();
  });

  it("does not emit feedback for disabled controls", () => {
    const system = createInteractionSystem({ sound: { enabled: false } });
    const emit = vi.spyOn(system, "emit");
    const node = document.createElement("button");
    node.setAttribute("aria-disabled", "true");
    const action = interactionFeedback(node, {
      system,
      source: "button",
      destination: "click",
    });

    node.dispatchEvent(pointerEnter("mouse"));
    node.click();

    expect(emit).not.toHaveBeenCalled();

    action.destroy();
    system.destroy();
  });
});
