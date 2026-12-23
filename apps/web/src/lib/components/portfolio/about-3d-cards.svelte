<script lang="ts">
import { onMount } from "svelte";
import { MULVERSE_MARK } from "@mulverse/identity";
import { PixelGlyph, prefersReducedMotion } from "@mulverse/ui";
import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";
import { m } from "#lib/paraglide/messages.js";

type ExpertiseCard = {
  code: string;
  label: string;
  items: string[];
  stackTilt: number;
  arcYaw: number;
};

const cards = $derived<ExpertiseCard[]>([
  {
    code: "S",
    label: m.about_card1_label(),
    items: m.about_card1_items().split("|"),
    stackTilt: -9,
    arcYaw: 14,
  },
  {
    code: "C",
    label: m.about_card2_label(),
    items: m.about_card2_items().split("|"),
    stackTilt: -3,
    arcYaw: 5,
  },
  {
    code: "T",
    label: m.about_card3_label(),
    items: m.about_card3_items().split("|"),
    stackTilt: 3,
    arcYaw: -5,
  },
  {
    code: "P",
    label: m.about_card4_label(),
    items: m.about_card4_items().split("|"),
    stackTilt: 9,
    arcYaw: -14,
  },
]);

let section: HTMLElement;
let spacerEl: HTMLDivElement;
let stageEl: HTMLDivElement;
let cardEls: Array<HTMLElement | null> = [];

function clamp01(val: number): number {
  return Math.min(1, Math.max(0, val));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

onMount(() => {
  if (!section || !spacerEl || !stageEl) return;

  const scroller = document.getElementById("main-content");
  const pageWash = document.getElementById("about-brand-wash");

  const updateScene = () => {
    const reduced = prefersReducedMotion();
    const isDesktop = window.innerWidth >= 812 && !reduced;

    // Smooth full-page background wash from dark FluidField -> --brand-primary
    if (pageWash) {
      const secRect = section.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      const enterT = clamp01((vh * 0.95 - secRect.top) / (vh * 0.6));
      pageWash.style.opacity = `${enterT.toFixed(3)}`;
    }

    if (!isDesktop) {
      stageEl.style.transform = "none";
      const vh = Math.max(1, window.innerHeight);
      for (const el of cardEls) {
        if (!el) continue;
        if (reduced) {
          el.style.transform = "rotateY(180deg)";
          continue;
        }
        const rect = el.getBoundingClientRect();
        const cardCenter = rect.top + rect.height * 0.5;
        // Flip smoothly from covered (0deg) to revealed (180deg) as the card enters view
        const flipT = easeInOutCubic(
          clamp01((vh * 0.92 - cardCenter) / (vh * 0.36)),
        );
        el.style.transform = `rotateY(${(flipT * 180).toFixed(2)}deg)`;
      }
      return;
    }

    const vh = Math.max(1, window.innerHeight);
    const vw = Math.max(1, window.innerWidth);
    const spacerRect = spacerEl.getBoundingClientRect();
    const maxPin = Math.max(1, spacerEl.offsetHeight - vh);
    const pinnedOffset = Math.min(maxPin, Math.max(0, -spacerRect.top));
    const progress = pinnedOffset / maxPin;

    stageEl.style.transform = `translate3d(0, ${pinnedOffset}px, 0)`;

    // Phase 1 (0.08 -> 0.48): Fan out from center deck into 4 columns
    const spreadT = easeInOutCubic(clamp01((progress - 0.08) / 0.4));
    const sampleWidth = cardEls[0]?.offsetWidth || Math.min(vw * 0.21, 288);
    const maxGap = Math.max(10, Math.min(vw * 0.022, 28));
    const step = Math.min(sampleWidth + maxGap, Math.max(sampleWidth + 8, (vw - 48) / 4));
    const isRtl = document.documentElement.dir === "rtl";

    for (let i = 0; i < cardEls.length; i += 1) {
      const el = cardEls[i];
      if (!el) continue;

      const card = cards[i];
      const offsetIndex = i - (cardEls.length - 1) / 2;
      const targetX = offsetIndex * step * (isRtl ? -1 : 1);
      const curX = targetX * spreadT;
      const curTilt = (card?.stackTilt ?? 0) * (1 - spreadT);

      // Phase 2 (0.45 -> 0.88): Staggered 3D rotateY flip (0 -> 180deg + subtle curved arc yaw)
      const flipStart = 0.45 + i * 0.06;
      const flipT = easeInOutCubic(clamp01((progress - flipStart) / 0.26));
      const arcYaw = (card?.arcYaw ?? 0) * (isRtl ? -1 : 1) * flipT;
      const rotateY = flipT * 180 + arcYaw;

      el.style.transform = `translate3d(${curX.toFixed(1)}px, 0, 0) rotateZ(${curTilt.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    }
  };

  let rafPending = 0;
  const scheduleUpdate = () => {
    if (rafPending) return;
    rafPending = window.requestAnimationFrame(() => {
      rafPending = 0;
      updateScene();
    });
  };

  updateScene();

  const context = gsap.context(() => {
    ScrollTrigger.create({
      trigger: section,
      scroller: scroller ?? undefined,
      start: "top bottom",
      end: "bottom bottom",
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: updateScene,
      onRefresh: updateScene,
    });
  }, section);

  const observer = new ResizeObserver(updateScene);
  observer.observe(spacerEl);

  (scroller ?? window).addEventListener("scroll", scheduleUpdate, {
    passive: true,
  });
  window.addEventListener("resize", updateScene, { passive: true });

  return () => {
    if (rafPending) window.cancelAnimationFrame(rafPending);
    observer.disconnect();
    (scroller ?? window).removeEventListener("scroll", scheduleUpdate);
    window.removeEventListener("resize", updateScene);
    context.revert();
  };
});
</script>

<section id="expertise" class="expertise-section" bind:this={section}>
	<div class="expertise-header layout-block-inner">
		<h2 class="expertise-heading">{m.about_cards_heading()}</h2>
		<div class="expertise-meta">
			<p class="expertise-subtitle">{m.about_cards_subtitle()}</p>
			<div class="expertise-badges" aria-hidden="true">
				{#each cards as card (card.code)}
					<span class="expertise-badge">
						<PixelGlyph value={card.code} class="expertise-badge-glyph" />
					</span>
				{/each}
			</div>
		</div>
	</div>

	<div class="flip-spacer" bind:this={spacerEl}>
		<div class="flip-stage" bind:this={stageEl}>
			<div class="flip-perspective">
				{#each cards as card, index (card.code)}
					<div
						class="flip-card"
						style={`z-index: ${cards.length - index};`}
						bind:this={cardEls[index]}
					>
						<!-- Front: Lusion-style geometric playing card with Mulverse Mark -->
						<div class="card-face card-front">
							<svg class="card-ornament" viewBox="0 0 280 400" fill="none" aria-hidden="true">
								<rect x="10" y="10" width="260" height="380" rx="14" stroke="currentColor" stroke-width="1.5" />
								<rect x="20" y="20" width="240" height="360" rx="8" stroke="currentColor" stroke-width="1" stroke-opacity="0.7" />
								<path d="M 20 80 L 80 20 M 200 20 L 260 80 M 20 320 L 80 380 M 200 380 L 260 320" stroke="currentColor" stroke-width="1" stroke-opacity="0.65" />
								<path d="M 140 36 L 244 200 L 140 364 L 36 200 Z" stroke="currentColor" stroke-width="1.15" />
								<path d="M 140 66 L 218 200 L 140 334 L 62 200 Z" stroke="currentColor" stroke-width="1" stroke-opacity="0.6" />
								<line x1="140" y1="20" x2="140" y2="380" stroke="currentColor" stroke-width="0.9" stroke-opacity="0.45" />
								<line x1="20" y1="200" x2="260" y2="200" stroke="currentColor" stroke-width="0.9" stroke-opacity="0.45" />
								<circle cx="140" cy="200" r="46" fill="var(--brand-primary)" stroke="currentColor" stroke-width="1.5" />
							</svg>
							<div class="card-front-mark" aria-hidden="true">
								<svg viewBox={MULVERSE_MARK.viewBox} fill="currentColor">
									<path d={MULVERSE_MARK.path} />
								</svg>
							</div>
						</div>

						<!-- Back: White playing card with top & mirrored bottom labels + 5 dotted items -->
						<div class="card-face card-back">
							<div class="card-back-corner">
								<span class="card-back-title">{card.label}</span>
								<PixelGlyph value={card.code} class="card-back-pip" />
							</div>

							<ul class="card-back-list">
								{#each card.items as item}
									<li>{item}</li>
								{/each}
							</ul>

							<div class="card-back-corner is-mirrored" aria-hidden="true">
								<span class="card-back-title">{card.label}</span>
								<PixelGlyph value={card.code} class="card-back-pip" />
							</div>
						</div>
					</div>
				{/each}
			</div>
		</div>
	</div>
</section>

<style>
	.expertise-section {
		position: relative;
		z-index: 2;
		width: 100%;
		padding-top: calc(var(--layout-column-gap) * 4);
		padding-bottom: calc(var(--layout-column-gap) * 3);
		color: var(--brand-foreground);
		overflow: clip;
	}

	.expertise-header {
		position: relative;
		z-index: 2;
		display: grid;
		grid-template-columns: minmax(0, 1.45fr) minmax(0, 0.55fr);
		align-items: start;
		gap: clamp(1.5rem, 4vw, 4rem);
		width: 100%;
		margin-bottom: clamp(1.5rem, 3vw, 3rem);
	}

	.expertise-heading {
		margin: 0;
		font-size: clamp(2.65rem, 10.2vw, 11.75rem);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-display);
		line-height: 0.94;
		text-transform: uppercase;
		overflow-wrap: break-word;
	}

	:global(html[dir='rtl']) .expertise-heading {
		letter-spacing: normal;
		line-height: 1.12;
	}

	.expertise-meta {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		padding-bottom: 0.4rem;
	}

	.expertise-subtitle {
		margin: 0;
		font-family: var(--font-mono);
		font-size: clamp(0.78rem, 0.95vw, var(--text-meta));
		line-height: 1.55;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--brand-foreground) 88%, transparent);
	}

	.expertise-badges {
		display: flex;
		gap: 0.45rem;
	}

	.expertise-badge {
		display: inline-grid;
		place-items: center;
		width: 2rem;
		height: 2.3rem;
		border-radius: 5px;
		border: 1px solid color-mix(in srgb, var(--brand-foreground) 42%, transparent);
		font-family: var(--font-mono);
		font-size: 0.72rem;
		font-weight: var(--font-weight-medium);
	}

	.flip-spacer {
		position: relative;
		z-index: 2;
		width: 100%;
		height: 340svh;
	}

	.flip-stage {
		position: relative;
		width: 100%;
		height: 100svh;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		will-change: transform;
	}

	.flip-perspective {
		position: relative;
		z-index: 1;
		width: 100%;
		height: min(70svh, 33rem);
		display: flex;
		align-items: center;
		justify-content: center;
		perspective: 1400px;
	}

	.flip-card {
		position: absolute;
		width: min(21vw, 18rem, 42svh);
		height: auto;
		aspect-ratio: 7 / 10;
		container-type: inline-size;
		transform-style: preserve-3d;
		will-change: transform;
	}

	.card-face {
		position: absolute;
		inset: 0;
		border-radius: clamp(14px, 5.5cqi, 24px);
		backface-visibility: hidden;
		-webkit-backface-visibility: hidden;
	}

	.card-front {
		background: var(--brand-primary);
		color: var(--foreground-inverse);
		border: 2px solid var(--foreground-inverse);
		display: grid;
		place-items: center;
		overflow: hidden;
		box-shadow: 0 24px 60px rgb(0 0 0 / 28%);
	}

	.card-ornament {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.card-front-mark {
		position: relative;
		z-index: 1;
		width: clamp(2.1rem, 16cqi, 4.2rem);
		height: clamp(2.1rem, 16cqi, 4.2rem);
		color: var(--foreground-inverse);
		display: grid;
		place-items: center;
	}

	.card-front-mark svg {
		width: 100%;
		height: 100%;
	}

	.card-back {
		transform: rotateY(180deg);
		background: var(--card);
		color: var(--card-foreground);
		border: 1px solid var(--border);
		padding: clamp(1.1rem, 8.5cqi, 2.25rem) clamp(1rem, 7.5cqi, 2rem);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		box-shadow: 0 28px 64px rgb(0 0 0 / 26%);
	}

	.card-back-corner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: clamp(0.4rem, 3cqi, 0.85rem);
	}

	.card-back-corner.is-mirrored {
		transform: rotate(180deg);
	}

	.card-back-title {
		font-size: clamp(1.08rem, 8.4cqi, 2.15rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: -0.02em;
		line-height: 1.15;
	}

	:global(html[dir='rtl']) .card-back-title {
		letter-spacing: normal;
	}

	:global(.expertise-badge-glyph) {
		width: auto;
		height: 0.72rem;
	}

	:global(.card-back-pip) {
		flex-shrink: 0;
		width: auto;
		height: clamp(1.35rem, 10cqi, 2.35rem);
		color: var(--card-foreground);
	}

	.card-back-list {
		margin: 0;
		padding: 0;
		list-style: none;
		display: flex;
		flex-direction: column;
	}

	.card-back-list li {
		padding-block: clamp(0.5rem, 4cqi, 1.15rem);
		font-size: clamp(0.84rem, 5.2cqi, 1.32rem);
		line-height: 1.38;
		color: color-mix(in srgb, var(--card-foreground) 84%, transparent);
		border-bottom: 1px dotted color-mix(in srgb, var(--brand-primary) 38%, transparent);
	}

	.card-back-list li:last-child {
		border-bottom: 0;
	}

	@media (max-width: 811px) {
		.expertise-section {
			padding-top: calc(var(--layout-column-gap) * 2.5);
			padding-bottom: calc(var(--layout-column-gap) * 2.5);
		}

		.expertise-header {
			grid-template-columns: minmax(0, 1fr);
			margin-bottom: 2rem;
		}

		.flip-spacer {
			height: auto !important;
		}

		.flip-stage {
			height: auto;
			padding-inline: var(--layout-margin);
			transform: none !important;
			overflow: visible;
		}

		.flip-perspective {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			height: auto;
			gap: 1.5rem;
			perspective: 1400px;
		}

		.flip-card {
			position: relative;
			width: 100%;
			height: auto;
			aspect-ratio: 7 / 10;
			transform-style: preserve-3d;
			will-change: transform;
		}
	}

	@media (min-width: 540px) and (max-width: 811px) {
		.flip-perspective {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 1.25rem;
		}
	}
</style>
