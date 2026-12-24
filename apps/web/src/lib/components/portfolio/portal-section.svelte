<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";
import { m } from "#lib/paraglide/messages.js";
import {
  createPortalScene,
  type PortalSceneController,
} from "./portal-scene.js";

let section: HTMLElement;
let pinSpacerEl: HTMLDivElement;
let stickyEl: HTMLDivElement;
let copyEl: HTMLDivElement;
let slotEl: HTMLDivElement;
let frameEl: HTMLDivElement;
let canvasEl: HTMLCanvasElement;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

onMount(() => {
  if (
    !section ||
    !pinSpacerEl ||
    !stickyEl ||
    !slotEl ||
    !frameEl ||
    !canvasEl
  ) {
    return;
  }

  const scroller = document.getElementById("main-content");
  let sceneCtrl: PortalSceneController | null = null;
  let lastSceneProgress = 0;
  let lastCanvasWidth = 492;
  let lastCanvasHeight = 332;
  let slotLeft = 0;
  let slotTop = 0;
  let slotWidth = 520;
  let slotHeight = 360;

  const ensureScene = () => {
    if (sceneCtrl) return;
    sceneCtrl = createPortalScene(canvasEl, section);
    sceneCtrl.setProgress(lastSceneProgress);
    sceneCtrl.resize(lastCanvasWidth, lastCanvasHeight);
  };

  const measureSlot = () => {
    const rect = slotEl.getBoundingClientRect();
    const stickyRect = stickyEl.getBoundingClientRect();
    slotLeft = rect.left - stickyRect.left;
    slotTop = rect.top - stickyRect.top;
    slotWidth = Math.max(1, rect.width);
    slotHeight = Math.max(1, rect.height);
  };

  const updatePortal = () => {
    const spacerRect = pinSpacerEl.getBoundingClientRect();
    const vh = Math.max(1, window.innerHeight);
    const vw = Math.max(1, window.innerWidth);
    const maxPin = Math.max(1, spacerRect.height - vh);
    const rawPinned = -spacerRect.top;
    const pinnedOffset = Math.min(maxPin, Math.max(0, rawPinned));
    const progress = pinnedOffset / maxPin;

    if (prefersReducedMotion()) {
      stickyEl.style.transform = "translate3d(0, 0, 0)";
      frameEl.style.left = `${slotLeft}px`;
      frameEl.style.top = `${slotTop}px`;
      frameEl.style.width = `${slotWidth}px`;
      frameEl.style.height = `${slotHeight}px`;
      frameEl.style.borderRadius = "26px";
      frameEl.style.padding = "14px";
      lastSceneProgress = 0;
      lastCanvasWidth = slotWidth - 28;
      lastCanvasHeight = slotHeight - 28;
      sceneCtrl?.setProgress(lastSceneProgress);
      sceneCtrl?.resize(lastCanvasWidth, lastCanvasHeight);
      return;
    }

    stickyEl.style.transform = `translate3d(0, ${pinnedOffset}px, 0)`;

    const sceneProgress = Math.min(
      1,
      Math.max(0, (progress - 0.16) / (1 - 0.16)),
    );
    lastSceneProgress = sceneProgress;
    sceneCtrl?.setProgress(sceneProgress);

    const expand = smoothstep(0.05, 0.45, progress);
    const textFade = 1 - smoothstep(0.02, 0.25, progress);

    if (copyEl) {
      copyEl.style.opacity = `${textFade}`;
      copyEl.style.transform = `translate3d(0, ${-expand * 28}px, 0)`;
    }

    const curLeft = slotLeft * (1 - expand);
    const curTop = slotTop * (1 - expand);
    const curWidth = slotWidth + (vw - slotWidth) * expand;
    const curHeight = slotHeight + (vh - slotHeight) * expand;
    const curRadius = 26 * (1 - expand);
    const curPad = 14 * (1 - expand);

    frameEl.style.left = `${curLeft}px`;
    frameEl.style.top = `${curTop}px`;
    frameEl.style.width = `${curWidth}px`;
    frameEl.style.height = `${curHeight}px`;
    frameEl.style.borderRadius = `${curRadius}px`;
    frameEl.style.padding = `${curPad}px`;

    lastCanvasWidth = curWidth - curPad * 2;
    lastCanvasHeight = curHeight - curPad * 2;
    sceneCtrl?.resize(lastCanvasWidth, lastCanvasHeight);
  };

  const handleResize = () => {
    measureSlot();
    updatePortal();
  };

  let rafPending = 0;
  const scheduleUpdate = () => {
    if (rafPending) return;
    rafPending = window.requestAnimationFrame(() => {
      rafPending = 0;
      updatePortal();
    });
  };

  measureSlot();
  updatePortal();

  const context = gsap.context(() => {
    ScrollTrigger.create({
      trigger: pinSpacerEl,
      scroller: scroller ?? undefined,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: updatePortal,
      onRefresh: handleResize,
    });
  }, section);

  const initObserver = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      ensureScene();
      initObserver.disconnect();
    },
    { root: scroller, rootMargin: "900px 0px" },
  );
  initObserver.observe(section);

  const observer = new ResizeObserver(handleResize);
  observer.observe(slotEl);
  observer.observe(stickyEl);
  observer.observe(pinSpacerEl);

  (scroller ?? window).addEventListener("scroll", scheduleUpdate, {
    passive: true,
  });
  window.addEventListener("resize", handleResize, { passive: true });

  return () => {
    if (rafPending) window.cancelAnimationFrame(rafPending);
    initObserver.disconnect();
    observer.disconnect();
    (scroller ?? window).removeEventListener("scroll", scheduleUpdate);
    window.removeEventListener("resize", handleResize);
    context.revert();
    sceneCtrl?.destroy();
  };
});
</script>

<section id="portal" class="portal-section" bind:this={section}>
	<div class="portal-header layout-block-inner">
		<h2 class="portal-title">{m.portal_heading()}</h2>
	</div>

	<div class="portal-pin-spacer" bind:this={pinSpacerEl}>
		<div class="portal-sticky" bind:this={stickyEl}>
			<div class="portal-grid layout-block-inner">
				<div class="portal-frame-slot" bind:this={slotEl}></div>
				<div class="portal-copy" bind:this={copyEl}>
					<p>{m.portal_paragraph_one()}</p>
					<p>{m.portal_paragraph_two()}</p>
				</div>
			</div>

			<div class="portal-frame" bind:this={frameEl}>
				<canvas class="portal-canvas" bind:this={canvasEl}></canvas>
			</div>
		</div>
	</div>
</section>

<style>
	.portal-section {
		position: relative;
		z-index: 2;
		width: 100%;
		padding-top: calc(var(--layout-column-gap) * 3.5);
		background: transparent;
	}

	.portal-header {
		position: relative;
		z-index: 2;
		width: 100%;
		margin-bottom: clamp(1.5rem, 3vw, 3rem);
	}

	.portal-title {
		max-width: 18ch;
		margin: 0;
		font-size: clamp(2rem, 4.2vw, 4.25rem);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-display);
		line-height: 1.04;
	}

	:global(html[dir='rtl']) .portal-title {
		letter-spacing: normal;
		line-height: 1.15;
	}

	.portal-pin-spacer {
		position: relative;
		width: 100%;
		height: 300svh;
	}

	.portal-sticky {
		position: absolute;
		top: 0;
		inset-inline: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		width: 100%;
		height: 100svh;
		overflow: hidden;
		padding-block: clamp(2.5rem, 5vw, 4.5rem);
		will-change: transform;
	}

	.portal-grid {
		position: relative;
		z-index: 2;
		display: grid;
		width: 100%;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: center;
		gap: clamp(2rem, 6vw, 6.5rem);
	}

	.portal-frame-slot {
		width: 100%;
		aspect-ratio: 1.38;
	}

	.portal-copy {
		display: flex;
		flex-direction: column;
		gap: 1.35rem;
		width: 100%;
		max-width: 30rem;
		margin-inline: auto;
		font-size: clamp(1rem, 1.12vw, 1.18rem);
		line-height: 1.6;
		color: var(--foreground);
		will-change: transform, opacity;
	}

	.portal-copy p {
		margin: 0;
	}

	.portal-frame {
		position: absolute;
		z-index: 3;
		background: var(--brand-secondary);
		box-shadow:
			0 24px 64px rgb(0 0 0 / 28%),
			inset 0 0 0 1px rgb(255 255 255 / 12%);
		overflow: hidden;
		will-change: left, top, width, height, border-radius, padding;
	}

	.portal-canvas {
		display: block;
		width: 100%;
		height: 100%;
		border-radius: inherit;
	}

	@media (max-width: 811px) {
		.portal-grid {
			grid-template-columns: minmax(0, 1fr);
			gap: 1.5rem;
		}

		.portal-frame-slot {
			aspect-ratio: 1.45;
		}
	}
</style>
