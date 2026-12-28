import { prefersReducedMotion } from "@mulverse/ui";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "./gsap.js";

let instance: Lenis | null = null;
let onTick: ((time: number) => void) | null = null;
let owner: { wrapper: HTMLElement; content: HTMLElement } | null = null;
let scrollTriggerConfigured = false;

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

  if (!scrollTriggerConfigured) {
    ScrollTrigger.config({
      ignoreMobileResize: true,
      limitCallbacks: true,
    });
    gsap.ticker.lagSmoothing(0);
    scrollTriggerConfigured = true;
  }

  if (!shouldUseSmoothScroll()) return null;

  instance = new Lenis({
    smoothWheel: true,
    syncTouch: true,
    syncTouchLerp: 0.13,
    touchInertiaExponent: 1.7,
    touchMultiplier: 1.22,
    lerp: 0.1,
    respectReducedMotion: prefersReducedMotion(),
    wrapper,
    content,
  });
  owner = { wrapper, content };
  instance.stop();

  ScrollTrigger.scrollerProxy(wrapper, {
    scrollTop(value?: number) {
      if (arguments.length && typeof value === "number") {
        instance?.scrollTo(value, { immediate: true });
        return value;
      }
      return instance ? instance.scroll : wrapper.scrollTop;
    },
    getBoundingClientRect() {
      return {
        top: 0,
        left: 0,
        width: window.innerWidth,
        height: wrapper.clientHeight || window.innerHeight,
      };
    },
    pinType: "transform",
  });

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

export function scrollToSection(
  target: string | number,
  lenisInstance: Lenis | null = instance,
): void {
  if (typeof window === "undefined") return;
  const reduced = prefersReducedMotion();

  if (typeof target === "string" && target.startsWith("#")) {
    const element = document.querySelector<HTMLElement>(target);
    if (!element) return;

    if (lenisInstance && !reduced) {
      lenisInstance.start();
      const wrapper = owner?.wrapper ?? document.getElementById("main-content");
      const targetPosition = wrapper
        ? Math.min(
            lenisInstance.limit,
            Math.max(
              0,
              wrapper.scrollTop +
                element.getBoundingClientRect().top -
                wrapper.getBoundingClientRect().top,
            ),
          )
        : element;
      lenisInstance.scrollTo(targetPosition, {
        duration: 1.15,
        force: true,
        easing: (progress) => Math.min(1, 1.001 - 2 ** (-10 * progress)),
      });
      return;
    }

    element.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
    return;
  }

  if (lenisInstance && !reduced) {
    lenisInstance.start();
    lenisInstance.scrollTo(target, {
      duration: 1.15,
      force: true,
      easing: (progress) => Math.min(1, 1.001 - 2 ** (-10 * progress)),
    });
    return;
  }

  const scroller = document.getElementById("main-content");
  scroller?.scrollTo({
    top: typeof target === "number" ? target : 0,
    behavior: reduced ? "auto" : "smooth",
  });
}
