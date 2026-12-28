import { prefersReducedMotion } from "@mulverse/ui";
import type Lenis from "lenis";

type GsapModule = typeof import("gsap");
type ScrollTriggerModule = typeof import("gsap/ScrollTrigger");

let lenisInstance: Lenis | null = null;
let gsapApi: GsapModule["gsap"] | null = null;
let scrollTriggerApi: ScrollTriggerModule["ScrollTrigger"] | null = null;
let onTick: ((time: number) => void) | null = null;
let onLenisScroll: ((lenis: Lenis) => void) | null = null;
let onNativeScroll: (() => void) | null = null;
let nativeScrollFrame = 0;
let initPromise: Promise<void> | null = null;
let disposed = false;

export async function initStoreScrollManager(
  onProgress?: (scroll: number, limit: number) => void,
): Promise<void> {
  if (typeof window === "undefined") return;
  disposed = false;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const [{ gsap }, { ScrollTrigger }, { default: LenisCtor }] =
      await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("lenis"),
      ]);

    if (disposed) return;

    gsapApi = gsap;
    scrollTriggerApi = ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({
      ignoreMobileResize: true,
      limitCallbacks: true,
    });
    gsap.ticker.lagSmoothing(0);

    if (!prefersReducedMotion()) {
      const lenis = new LenisCtor({
        autoRaf: false,
        smoothWheel: true,
        syncTouch: true,
        syncTouchLerp: 0.13,
        touchInertiaExponent: 1.7,
        touchMultiplier: 1.22,
        lerp: 0.1,
        respectReducedMotion: true,
      });
      lenisInstance = lenis;

      onLenisScroll = (instance: Lenis) => {
        ScrollTrigger.update();
        onProgress?.(instance.scroll, instance.limit);
      };
      lenis.on("scroll", onLenisScroll);

      onTick = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(onTick);
    } else {
      onNativeScroll = () => {
        ScrollTrigger.update();
        if (nativeScrollFrame) return;
        nativeScrollFrame = window.requestAnimationFrame(() => {
          nativeScrollFrame = 0;
          const limit = Math.max(
            0,
            document.documentElement.scrollHeight - window.innerHeight,
          );
          onProgress?.(window.scrollY, limit);
        });
      };
      window.addEventListener("scroll", onNativeScroll, { passive: true });
      onNativeScroll();
    }

    ScrollTrigger.refresh();
  })();

  return initPromise;
}

export function pauseStoreScroll(): void {
  lenisInstance?.stop();
}

export function resumeStoreScroll(): void {
  if (!lenisInstance) return;
  lenisInstance.start();
  lenisInstance.resize();
}

export function refreshStoreScrollTriggers(): void {
  lenisInstance?.resize();
  scrollTriggerApi?.refresh();
}

export function scrollToTop(immediate = false): void {
  if (typeof window === "undefined") return;
  const reduced = prefersReducedMotion();
  if (lenisInstance && !reduced) {
    lenisInstance.start();
    lenisInstance.scrollTo(0, {
      immediate,
      force: true,
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
    });
    return;
  }
  window.scrollTo({
    top: 0,
    behavior: immediate || reduced ? "auto" : "smooth",
  });
}

export function scrollToElement(target: HTMLElement | null): void {
  if (typeof window === "undefined" || !target) return;
  const reduced = prefersReducedMotion();
  if (lenisInstance && !reduced) {
    lenisInstance.start();
    lenisInstance.scrollTo(target, {
      duration: 1.15,
      force: true,
      easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
    });
    return;
  }
  target.scrollIntoView({
    behavior: reduced ? "auto" : "smooth",
    block: "start",
  });
}

export function destroyStoreScrollManager(): void {
  disposed = true;
  initPromise = null;
  if (onTick && gsapApi) {
    gsapApi.ticker.remove(onTick);
    onTick = null;
  }
  if (lenisInstance && onLenisScroll) {
    lenisInstance.off("scroll", onLenisScroll);
    onLenisScroll = null;
  }
  if (lenisInstance) {
    lenisInstance.destroy();
    lenisInstance = null;
  }
  if (onNativeScroll) {
    window.removeEventListener("scroll", onNativeScroll);
    onNativeScroll = null;
  }
  if (nativeScrollFrame) {
    window.cancelAnimationFrame(nativeScrollFrame);
    nativeScrollFrame = 0;
  }
  gsapApi = null;
  scrollTriggerApi = null;
}
