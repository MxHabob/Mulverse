import { prefersReducedMotion } from "@mulverse/ui";
import Lenis from "lenis";

export type SmoothScrollCleanup = () => void;

export function attachSmoothScroll(
  wrapper: HTMLElement,
  content: HTMLElement,
  onScrollUpdate?: (scrollTop: number, limit: number) => void,
): SmoothScrollCleanup {
  if (typeof window === "undefined") return () => {};

  if (prefersReducedMotion()) {
    const handleNativeScroll = () => {
      const limit = Math.max(0, wrapper.scrollHeight - wrapper.clientHeight);
      onScrollUpdate?.(wrapper.scrollTop, limit);
    };
    wrapper.addEventListener("scroll", handleNativeScroll, { passive: true });
    handleNativeScroll();
    return () => {
      wrapper.removeEventListener("scroll", handleNativeScroll);
    };
  }

  const lenis = new Lenis({
    wrapper,
    content,
    smoothWheel: true,
    syncTouch: true,
    syncTouchLerp: 0.13,
    touchInertiaExponent: 1.7,
    touchMultiplier: 1.22,
    lerp: 0.1,
    respectReducedMotion: false,
  });

  lenis.on("scroll", (instance: Lenis) => {
    onScrollUpdate?.(instance.scroll, instance.limit);
  });

  let rafId = 0;
  const raf = (time: number) => {
    lenis.raf(time);
    rafId = window.requestAnimationFrame(raf);
  };
  rafId = window.requestAnimationFrame(raf);

  return () => {
    window.cancelAnimationFrame(rafId);
    lenis.destroy();
  };
}
