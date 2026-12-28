<script lang="ts">
import { afterNavigate, goto } from "$app/navigation";
import { onMount } from "svelte";
import { Link } from "@mulverse/ui";
import type Lenis from "lenis";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  lenis: Lenis | null;
  nextPage: {
    title: string;
    href: string;
  };
};

let { lenis, nextPage }: Props = $props();
let section: HTMLElement;
let progress = $state(0);
let navigationStarted = false;
let scrollLocked = false;
let touchY: number | null = null;
let progressResetTimer = 0;

function navigateToNextPage(): void {
  if (navigationStarted) return;
  navigationStarted = true;
  void goto(nextPage.href).catch((error: unknown) => {
    navigationStarted = false;
    scrollLocked = false;
    lenis?.start();
    console.error("Failed to navigate to the next page.", error);
  });
}

afterNavigate(() => {
  window.clearTimeout(progressResetTimer);
  navigationStarted = false;
  scrollLocked = false;
  progress = 0;
});

onMount(() => {
  const isSectionReady = (): boolean => {
    const bounds = section.getBoundingClientRect();
    return bounds.top >= -1 && bounds.bottom <= window.innerHeight + 1;
  };
  const clearProgressDecay = (): void => {
    window.clearTimeout(progressResetTimer);
  };
  const scheduleProgressDecay = (): void => {
    clearProgressDecay();
    const decay = (): void => {
      progress = Math.max(0, progress - 0.05);
      if (progress > 0) {
        progressResetTimer = window.setTimeout(decay, 75);
      }
    };
    progressResetTimer = window.setTimeout(decay, 650);
  };
  const updateProgress = (delta: number): void => {
    if (navigationStarted || delta === 0) return;
    scrollLocked = true;
    lenis?.stop();
    progress = Math.min(1, Math.max(0, progress + delta / 500));
    scheduleProgressDecay();
    if (progress >= 1) navigateToNextPage();
  };
  const releaseScroll = (): void => {
    if (!scrollLocked) return;
    clearProgressDecay();
    scrollLocked = false;
    progress = 0;
    lenis?.start();
  };
  const allowReverseScroll = (): void => {
    scrollLocked = false;
    lenis?.start();
  };
  const onWheel = (event: WheelEvent): void => {
    if (!isSectionReady()) {
      releaseScroll();
      return;
    }
    if (event.deltaY < 0) {
      allowReverseScroll();
      return;
    }
    if (event.deltaY === 0) return;

    event.preventDefault();
    const scale =
      event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
          ? window.innerHeight
          : 1;
    const delta = event.deltaY * scale;
    updateProgress(delta);
  };
  const onTouchStart = (event: TouchEvent): void => {
    touchY = event.touches[0]?.clientY ?? null;
  };
  const onTouchMove = (event: TouchEvent): void => {
    const currentY = event.touches[0]?.clientY;
    if (touchY === null || currentY === undefined) return;

    const delta = touchY - currentY;
    touchY = currentY;
    if (!isSectionReady()) {
      releaseScroll();
      return;
    }
    if (delta < 0) {
      allowReverseScroll();
      return;
    }
    if (delta === 0) return;

    event.preventDefault();
    updateProgress(delta);
  };
  const clearTouch = (): void => {
    touchY = null;
  };

  let listenersAttached = false;
  const attachListeners = (): void => {
    if (listenersAttached) return;
    listenersAttached = true;
    window.addEventListener("wheel", onWheel, {
      capture: true,
      passive: false,
    });
    window.addEventListener("touchstart", onTouchStart, {
      capture: true,
      passive: true,
    });
    window.addEventListener("touchmove", onTouchMove, {
      capture: true,
      passive: false,
    });
    window.addEventListener("touchend", clearTouch, true);
    window.addEventListener("touchcancel", clearTouch, true);
  };
  const detachListeners = (): void => {
    if (!listenersAttached) return;
    listenersAttached = false;
    window.removeEventListener("wheel", onWheel, true);
    window.removeEventListener("touchstart", onTouchStart, true);
    window.removeEventListener("touchmove", onTouchMove, true);
    window.removeEventListener("touchend", clearTouch, true);
    window.removeEventListener("touchcancel", clearTouch, true);
    releaseScroll();
  };

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting) {
        attachListeners();
      } else {
        detachListeners();
      }
    },
    { rootMargin: "120px 0px" },
  );
  observer.observe(section);

  return () => {
    clearProgressDecay();
    observer.disconnect();
    detachListeners();
    if (scrollLocked) lenis?.start();
  };
});
</script>

<section class="next-page-section" bind:this={section} aria-labelledby="next-page-title">
	<div class="next-page-prompt">
		<p>{m.footer_keep_scrolling_line_one()}</p>
		<p>{m.footer_keep_scrolling_line_two()}</p>
	</div>
	<div class="next-page-main">
		<h2 id="next-page-title">{nextPage.title}</h2>
		<Link
			class="next-page-link"
			variant="secondary"
			href={nextPage.href}
			aria-label={m.nav_go_to({ label: nextPage.title })}
		>
			<span>{m.footer_next_page()}</span>
			<span
				class="next-page-progress"
				role="progressbar"
				aria-label={m.footer_next_page()}
				aria-valuemin="0"
				aria-valuemax="100"
				aria-valuenow={Math.round(progress * 100)}
			>
				<span class="next-page-progress-fill" style={`--progress: ${progress}`}></span>
			</span>
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path d="M4 12h15m-6-6 6 6-6 6" />
			</svg>
		</Link>
	</div>
</section>

<style>
	.next-page-section {
		position: relative;
		z-index: 6;
		display: flex;
		min-height: clamp(20rem, 48svh, 38rem);
		flex-direction: column;
		justify-content: space-between;
		overflow: hidden;
		padding-block: clamp(3rem, 8svh, 6rem) clamp(2rem, 5svh, 4rem);
		padding-inline: 0;
		background: var(--canvas);
		box-shadow: none;
		color: var(--foreground);
	}

	.next-page-prompt {
		padding-inline: var(--layout-margin);
		font-size: var(--text-label);
		letter-spacing: var(--tracking-label);
		line-height: var(--leading-copy);
		text-transform: uppercase;
	}

	.next-page-prompt p {
		margin: 0;
	}

	.next-page-main {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--layout-column-gap);
		padding-inline: var(--layout-margin);
	}

	.next-page-main h2 {
		max-width: 70%;
		margin: 0;
		font-size: var(--text-heading);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-heading);
		line-height: var(--leading-heading);
		text-transform: uppercase;
	}

	:global(.next-page-link) {
		display: flex;
		min-width: min(38%, 21rem);
		align-items: center;
		gap: clamp(0.75rem, 1.2vw, 1.5rem);
		color: inherit;
		font-size: var(--text-label);
		font-weight: inherit;
		letter-spacing: var(--tracking-label);
		text-decoration: none;
		text-transform: uppercase;
	}

	:global(.next-page-link:hover) {
		color: inherit;
		text-decoration: none;
	}

	.next-page-progress {
		position: relative;
		display: block;
		height: 0.25rem;
		flex: 1;
		overflow: hidden;
		background: color-mix(in srgb, currentColor 20%, transparent);
	}

	.next-page-progress-fill {
		position: absolute;
		inset: 0;
		background: currentColor;
		transform: scaleX(var(--progress, 0));
		transform-origin: left center;
		transition: transform 75ms linear;
	}

	:global(.next-page-link svg) {
		width: 1.25rem;
		height: 1.25rem;
		flex: 0 0 auto;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.5;
		transform: scaleX(var(--inline-direction));
		transition: transform var(--duration-normal) var(--ease-standard);
	}

	:global(.next-page-link:hover svg) {
		transform: translateX(calc(var(--inline-direction) * 0.25rem))
			scaleX(var(--inline-direction));
	}

	:global([dir='rtl']) .next-page-progress-fill {
		transform-origin: right center;
	}

	:global(html[dir='rtl']) .next-page-prompt,
	:global(html[dir='rtl']) .next-page-main h2,
	:global(html[dir='rtl'] .next-page-link) {
		letter-spacing: 0;
	}

	@media (max-width: 811px) {
		.next-page-section {
			min-height: clamp(18rem, 42svh, 24rem);
			padding-block: 2rem 1.5rem;
		}

		.next-page-main {
			align-items: flex-start;
			flex-direction: column;
		}

		.next-page-main h2 {
			max-width: 100%;
			font-size: var(--text-display);
		}

		:global(.next-page-link) {
			width: 100%;
			min-width: 0;
			font-size: var(--text-label);
		}
	}
</style>
