import Lenis from "lenis";
import { prefersReducedMotion } from "@mulverse/ui";
import { gsap, ScrollTrigger } from "./gsap.js";

let instance: Lenis | null = null;
let onTick: ((time: number) => void) | null = null;
let owner: { wrapper: HTMLElement; content: HTMLElement } | null = null;

export function shouldUseSmoothScroll(): boolean {
  if (typeof window === "undefined") return false;
  if (prefersReducedMotion()) return false;
  return true;
}

export function initScrollManager(
  wrapper: HTMLElement,
  content: HTMLElement,
): Lenis | null {
  if (typeof window === "undefined") return null;
  if (instance) {
    if (owner?.wrapper !== wrapper || owner.content !== content) {
      throw new Error(
        "The scroll manager is already owned by a different application shell.",
      );
    }
    return instance;
  }
  if (!shouldUseSmoothScroll()) return null;

  instance = new Lenis({
    smoothWheel: true,
    syncTouch: true,
    syncTouchLerp: 0.12,
    touchMultiplier: 1,
    lerp: 0.12,
    respectReducedMotion: prefersReducedMotion(),
    wrapper,
    content,
  });
  owner = { wrapper, content };
  instance.stop();
  onTick = (time: number) => instance?.raf(time * 1000);
  gsap.ticker.add(onTick);

  return instance;
}

export function refreshScrollTriggers(): void {
  ScrollTrigger.refresh();
}

export function updateScrollTriggers(): void {
  ScrollTrigger.update();
}

export function destroyScrollManager(): void {
  if (onTick) {
    gsap.ticker.remove(onTick);
    onTick = null;
  }
  if (instance) {
    instance.destroy();
    instance = null;
  }
  owner = null;
}
