import { KeyboardControls } from "@react-three/drei";
import * as React from "react";

export type KeyboardKeys = {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
};

const KEYBOARD_MAP = [
  { name: "forward", keys: ["w", "W", "ArrowUp"] },
  { name: "backward", keys: ["s", "S", "ArrowDown"] },
  { name: "left", keys: ["a", "A", "ArrowLeft"] },
  { name: "right", keys: ["d", "D", "ArrowRight"] },
  { name: "up", keys: ["e", "E"] },
  { name: "down", keys: ["q", "Q"] },
];

export function KeyboardControlsProvider({ children }: React.PropsWithChildren) {
  return <KeyboardControls map={KEYBOARD_MAP}>{children}</KeyboardControls>;
}
