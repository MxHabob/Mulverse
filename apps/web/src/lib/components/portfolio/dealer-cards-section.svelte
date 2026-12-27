<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";
import { m } from "#lib/paraglide/messages.js";

type DealerCard = {
  num: string;
  label: string;
  title: string;
  desc: string;
  video: string;
  variant: "light" | "primary" | "tinted" | "ink";
};

function parseTag(
  raw: string,
  fallbackIndex: number,
): { num: string; label: string } {
  const parts = raw.split("·").map((s) => s.trim());
  if (parts.length >= 2) {
    return {
      num: `(${Number.parseInt(parts[0], 10) || fallbackIndex})`,
      label: parts.slice(1).join(" · "),
    };
  }
  return { num: `(${fallbackIndex})`, label: raw };
}

const cards = $derived<DealerCard[]>([
  {
    ...parseTag(m.dealer_card1_tag(), 1),
    title: m.dealer_card1_title(),
    desc: m.dealer_card1_desc(),
    video: "/dealer/card-1.mp4",
    variant: "light",
  },
  {
    ...parseTag(m.dealer_card2_tag(), 2),
    title: m.dealer_card2_title(),
    desc: m.dealer_card2_desc(),
    video: "/dealer/card-2.mp4",
    variant: "tinted",
  },
  {
    ...parseTag(m.dealer_card3_tag(), 3),
    title: m.dealer_card3_title(),
    desc: m.dealer_card3_desc(),
    video: "/dealer/card-3.mp4",
    variant: "ink",
  },
  {
    ...parseTag(m.dealer_card4_tag(), 4),
    title: m.dealer_card4_title(),
    desc: m.dealer_card4_desc(),
    video: "/dealer/card-4.mp4",
    variant: "primary",
  },
  {
    ...parseTag(m.dealer_card5_tag(), 5),
    title: m.dealer_card5_title(),
    desc: m.dealer_card5_desc(),
    video: "/dealer/card-5.mp4",
    variant: "light",
  },
  {
    ...parseTag(m.dealer_card6_tag(), 6),
    title: m.dealer_card6_title(),
    desc: m.dealer_card6_desc(),
    video: "/dealer/card-6.mp4",
    variant: "primary",
  },
]);

let section: HTMLElement;
let spacerEl: HTMLDivElement;
let stageEl: HTMLDivElement;
let cardEls: Array<HTMLElement | null> = [];
let videosActive = $state(false);

function clamp01(val: number): number {
  return Math.min(1, Math.max(0, val));
}

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

onMount(() => {
  if (!section || !spacerEl || !stageEl) return;

  const mediaObserver = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting) {
        videosActive = true;
        mediaObserver.disconnect();
      }
    },
    { rootMargin: "600px 0px" },
  );
  mediaObserver.observe(section);

  const scroller = document.getElementById("main-content");

  const updateDeck = () => {
    const vh = Math.max(1, window.innerHeight);
    const vw = Math.max(1, window.innerWidth);
    const spacerRect = spacerEl.getBoundingClientRect();
    const maxPin = Math.max(1, spacerEl.offsetHeight - vh);
    const pinnedOffset = Math.min(maxPin, Math.max(0, -spacerRect.top));
    const progress = pinnedOffset / maxPin;

    if (prefersReducedMotion()) {
      stageEl.style.transform = "none";
      for (const el of cardEls) {
        if (!el) continue;
        el.style.opacity = "1";
        el.style.transform = "none";
      }
      return;
    }

    stageEl.style.transform = `translate3d(0, ${pinnedOffset}px, 0)`;

    const total = cardEls.length;
    const transitions = Math.max(1, total - 1);
    const slice = 1 / transitions;

    // Comfortable dwell window: card enters in first 56% of each slice,
    // leaving 44% resting pause before the next card deals in from the side.
    const enterProgress = (idx: number) => {
      if (idx === 0) return 1;
      const start = (idx - 1) * slice + slice * 0.14;
      return easeOutCubic(clamp01((progress - start) / (slice * 0.56)));
    };

    for (let i = 0; i < total; i += 1) {
      const el = cardEls[i];
      if (!el) continue;

      const localT = enterProgress(i);
      let depth = 0;
      for (let j = i + 1; j < total; j += 1) {
        depth += enterProgress(j);
      }

      const fromSide = i % 2 === 0 ? -1 : 1;
      const enterX =
        i === 0 ? 0 : fromSide * Math.min(vw * 0.8, 980) * (1 - localT);
      const enterY = i === 0 ? 0 : vh * 0.12 * (1 - localT);
      const enterRot = i === 0 ? 0 : fromSide * 12 * (1 - localT);
      const pushY = -depth * 20;
      const pushScale = 1 - depth * 0.04;
      const opacity = i === 0 ? 1 : clamp01(localT * 3.5);
      const brightness = Math.max(0.75, 1 - depth * 0.055);

      el.style.opacity = `${opacity}`;
      el.style.filter = `brightness(${brightness.toFixed(3)})`;
      el.style.transform = `translate3d(${enterX.toFixed(1)}px, ${(enterY + pushY).toFixed(1)}px, 0) rotate(${enterRot.toFixed(2)}deg) scale(${pushScale.toFixed(4)})`;
    }
  };

  let rafPending = 0;
  const scheduleUpdate = () => {
    if (rafPending) return;
    rafPending = window.requestAnimationFrame(() => {
      rafPending = 0;
      updateDeck();
    });
  };

  updateDeck();

  const context = gsap.context(() => {
    ScrollTrigger.create({
      trigger: spacerEl,
      scroller: scroller ?? undefined,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: updateDeck,
      onRefresh: updateDeck,
    });
  }, section);

  const observer = new ResizeObserver(updateDeck);
  observer.observe(spacerEl);

  (scroller ?? window).addEventListener("scroll", scheduleUpdate, {
    passive: true,
  });
  window.addEventListener("resize", updateDeck, { passive: true });

  return () => {
    if (rafPending) window.cancelAnimationFrame(rafPending);
    mediaObserver.disconnect();
    observer.disconnect();
    (scroller ?? window).removeEventListener("scroll", scheduleUpdate);
    window.removeEventListener("resize", updateDeck);
    context.revert();
  };
});
</script>

<section id="pillars" class="dealer-section" bind:this={section}>
	<div class="dealer-header layout-block-inner">
		<h2 class="dealer-heading">{m.dealer_heading()}</h2>
	</div>

	<div class="dealer-spacer" bind:this={spacerEl}>
		<div class="dealer-stage" bind:this={stageEl}>
			<div class="dealer-deck">
				{#each cards as card, index (card.num)}
					<article
						class={`dealer-card is-${card.variant}`}
						style={`z-index: ${index + 1};`}
						bind:this={cardEls[index]}
					>
						<div class="dealer-card-body">
							<div class="dealer-card-top">
								<span class="dealer-card-num">{card.num}</span>
								<span class="dealer-card-tag">{card.label}</span>
							</div>
							<div class="dealer-card-bottom">
								<h3 class="dealer-card-title">{card.title}</h3>
								<p class="dealer-card-desc">{card.desc}</p>
							</div>
						</div>
						<div class="dealer-card-media">
							<video
								autoplay={videosActive}
								loop
								muted
								playsinline
								preload={videosActive ? "metadata" : "none"}
								aria-label={card.title}
							>
								{#if videosActive}
									<source src={card.video} type="video/mp4" />
								{/if}
							</video>
						</div>
					</article>
				{/each}
			</div>
		</div>
	</div>
</section>

<style>
	.dealer-section {
		position: relative;
		z-index: 2;
		width: 100%;
		padding-top: calc(var(--layout-column-gap) * 3);
		background: transparent;
		overflow: clip;
	}

	.dealer-header {
		width: 100%;
		margin-bottom: clamp(1rem, 2vw, 2rem);
	}

	.dealer-heading {
		margin: 0;
		font-size: var(--text-heading);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-heading);
		line-height: var(--leading-heading);
		color: var(--foreground);
	}

	:global(html[dir='rtl']) .dealer-heading {
		letter-spacing: normal;
	}

	.dealer-spacer {
		position: relative;
		width: 100%;
		height: 460svh;
	}

	.dealer-stage {
		position: relative;
		width: 100%;
		height: 100svh;
		display: flex;
		align-items: center;
		justify-content: center;
		padding-inline: var(--layout-margin);
		overflow: hidden;
		will-change: transform;
	}

	.dealer-deck {
		position: relative;
		width: min(100%, 74rem);
		height: min(58svh, 31rem);
		margin-top: 2rem;
		z-index: 1;
	}

	.dealer-card {
		--card-bg: var(--canvas);
		--card-fg: var(--foreground);
		--card-muted: var(--muted-foreground);
		--card-accent: var(--brand-primary);
		--card-border: var(--border);
		position: absolute;
		inset: 0;
		display: grid;
		grid-template-columns: minmax(0, 1.32fr) minmax(0, 0.92fr);
		align-items: stretch;
		gap: clamp(1.5rem, 3vw, 3rem);
		padding: clamp(1.35rem, 2.4vw, 2rem);
		border-radius: calc(var(--layout-column-gap) * 0.28);
		background: var(--card-bg);
		color: var(--card-fg);
		border: 1px solid var(--card-border);
		box-shadow:
			0 12px 32px rgb(0 0 0 / 8%),
			0 2px 8px rgb(0 0 0 / 4%);
		transform-origin: center top;
		opacity: 0;
		will-change: transform, opacity, filter;
	}

	.dealer-card.is-primary {
		--card-bg: var(--brand-primary);
		--card-fg: var(--brand-foreground);
		--card-muted: color-mix(in srgb, var(--brand-foreground) 88%, transparent);
		--card-accent: var(--brand-foreground);
		--card-border: color-mix(in srgb, var(--brand-foreground) 20%, transparent);
	}

	.dealer-card.is-tinted {
		--card-bg: color-mix(in oklch, var(--brand-primary) 12%, var(--canvas));
		--card-fg: var(--foreground);
		--card-muted: color-mix(in srgb, var(--foreground) 78%, transparent);
		--card-accent: var(--brand-primary);
		--card-border: color-mix(in oklch, var(--brand-primary) 24%, var(--border));
	}

	.dealer-card.is-ink {
		--card-bg: var(--foreground);
		--card-fg: var(--canvas);
		--card-muted: color-mix(in srgb, var(--canvas) 82%, transparent);
		--card-accent: color-mix(in oklch, var(--brand-primary) 60%, var(--canvas));
		--card-border: color-mix(in srgb, var(--canvas) 16%, transparent);
	}

	:global(html.dark) .dealer-card {
		box-shadow:
			0 14px 36px rgb(0 0 0 / 30%),
			0 2px 10px rgb(0 0 0 / 18%);
	}

	.dealer-card-body {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		min-width: 0;
		padding-block: 0.25rem;
	}

	.dealer-card-top {
		display: flex;
		align-items: center;
		gap: clamp(1.25rem, 3vw, 3rem);
	}

	.dealer-card-num,
	.dealer-card-tag {
		font-family: var(--font-mono);
		font-size: var(--text-meta);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
		color: var(--card-accent);
	}

	.dealer-card-bottom {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: end;
		gap: clamp(1rem, 2.2vw, 2.25rem);
	}

	.dealer-card-title {
		margin: 0;
		font-size: clamp(1.5rem, 2.6vw, 2.5rem);
		font-weight: var(--font-weight-semibold);
		letter-spacing: var(--tracking-display);
		line-height: 1.08;
		color: var(--card-fg);
	}

	:global(html[dir='rtl']) .dealer-card-title,
	:global(html[dir='rtl']) .dealer-card-tag {
		letter-spacing: normal;
	}

	:global(html[dir='rtl']) .dealer-card-title {
		line-height: 1.2;
	}

	.dealer-card-desc {
		margin: 0;
		font-size: clamp(0.82rem, 0.9vw, 0.95rem);
		line-height: 1.5;
		color: var(--card-muted);
	}

	.dealer-card-media {
		position: relative;
		width: 100%;
		height: 100%;
		border-radius: calc(var(--layout-column-gap) * 0.2);
		overflow: hidden;
		background: var(--canvas);
	}

	.dealer-card-media video {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	@media (max-width: 811px) {
		.dealer-deck {
			width: 100%;
			height: min(74svh, 33rem);
			margin-top: 1.25rem;
		}

		.dealer-card {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto minmax(0, 1fr);
			gap: 1rem;
			padding: 1.25rem;
			box-shadow: none;
		}

		.dealer-card-body {
			gap: 1.25rem;
		}

		.dealer-card-bottom {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.65rem;
		}

		.dealer-card-media {
			min-height: 10rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.dealer-spacer {
			height: auto;
			padding-block: 3rem;
		}

		.dealer-stage {
			height: auto;
		}

		.dealer-deck {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			width: min(100%, 74rem);
			height: auto;
			margin-top: 0;
			gap: 1.5rem;
		}

		.dealer-card {
			position: static;
			opacity: 1;
			filter: none !important;
			transform: none !important;
		}
	}
</style>
