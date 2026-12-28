<script lang="ts">
import { onMount, tick } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { m } from "#lib/paraglide/messages.js";
import { gsap } from "#lib/motion/gsap.js";
import FloatingMeshes from "./floating-meshes.svelte";

type GridPosition = {
  index: number;
  x: number;
  y: number;
};

let hero: HTMLElement;
let marquee: HTMLDivElement;
let marqueeTrack: HTMLDivElement;
let isMobile = $state(false);
let isMaskHidden = $state(false);
let cells = $state<GridPosition[]>(desktopPositions());
let rectangleRefs = $state<(SVGRectElement | undefined)[]>([]);
let currentPositions = desktopPositions();
let gridWidth = $state(16.67);
let gridHeight = $state(50);
let maskTimeline: gsap.core.Timeline | undefined;
let maskDelay: gsap.core.Tween | undefined;

function desktopPositions(): GridPosition[] {
  return [
    { index: 0, x: 0, y: 50 },
    { index: 1, x: 16.67, y: 0 },
    { index: 2, x: 33.34, y: 0 },
    { index: 3, x: 50.01, y: 0 },
    { index: 4, x: 66.68, y: 50 },
    { index: 5, x: 83.35, y: 50 },
    { index: 6, x: 33.34, y: 50 },
  ];
}

function mobilePositions(): GridPosition[] {
  return [
    { index: 0, x: 0, y: 0 },
    { index: 1, x: 20, y: 0 },
    { index: 2, x: 60, y: 0 },
    { index: 3, x: 20, y: 20 },
    { index: 4, x: 80, y: 20 },
    { index: 5, x: 20, y: 40 },
    { index: 6, x: 60, y: 40 },
    { index: 7, x: 40, y: 60 },
    { index: 8, x: 80, y: 60 },
    { index: 9, x: 20, y: 80 },
    { index: 10, x: 60, y: 80 },
  ];
}

function performMoves(): GridPosition[][] {
  const groups: GridPosition[][] = [];
  const directions = [
    { x: -gridWidth, y: 0 },
    { x: gridWidth, y: 0 },
    { x: 0, y: -gridHeight },
    { x: 0, y: gridHeight },
  ];

  for (
    let group = 0, groupCount = Math.floor(Math.random() * 8) + 1;
    group < groupCount;
    group += 1
  ) {
    const moves: GridPosition[] = [];
    const moved = new Set<number>();
    const moveCount = Math.floor(Math.random() * 3) + 1;

    for (let step = 0; step < moveCount; step += 1) {
      const candidates = currentPositions.filter(
        (position) => !moved.has(position.index),
      );
      if (!candidates.length) break;

      const position =
        candidates[Math.floor(Math.random() * candidates.length)];
      for (const direction of directions) {
        const next = {
          index: position.index,
          x: Number((position.x + direction.x).toFixed(2)),
          y: Number((position.y + direction.y).toFixed(2)),
        };
        const isWithinBounds =
          next.x > -0.5 && next.x < 90 && next.y > -0.5 && next.y < 90;
        const isOccupied = currentPositions.some(
          (other) =>
            other.index !== position.index &&
            other.x === next.x &&
            other.y === next.y,
        );

        if (isWithinBounds && !isOccupied) {
          currentPositions[position.index] = next;
          moves.push(next);
          moved.add(position.index);
          break;
        }
      }
    }

    if (moves.length) groups.push(moves);
  }

  return groups;
}

function runMaskAnimation(): void {
  const groups = performMoves();
  if (!groups.length) {
    maskDelay = gsap.delayedCall(2, runMaskAnimation);
    return;
  }

  maskTimeline = gsap.timeline({
    id: "hero-mask-movement",
    onComplete: runMaskAnimation,
  });
  groups.forEach((group, groupIndex) => {
    group.forEach((move, moveIndex) => {
      const position =
        groupIndex === 0 && moveIndex === 0 ? 2 : moveIndex === 0 ? ">" : "<";
      const rectangle = rectangleRefs[move.index];
      if (!rectangle) {
        throw new Error(`Missing hero mask rectangle for cell ${move.index}.`);
      }
      maskTimeline?.to(
        rectangle,
        {
          attr: { x: move.x, y: move.y },
          duration: 1,
          ease: "power2.inOut",
        },
        position,
      );
    });
  });
}

onMount(() => {
  let context: gsap.Context | undefined;
  let setupVersion = 0;
  let disposed = false;
  const setup = async (): Promise<void> => {
    const version = ++setupVersion;
    context?.revert();
    maskTimeline?.kill();
    maskDelay?.kill();
    isMobile = window.matchMedia("(max-width: 811px)").matches;
    gridWidth = isMobile ? 20 : 16.67;
    gridHeight = isMobile ? 20 : 50;
    currentPositions = (isMobile ? mobilePositions() : desktopPositions()).map(
      (position) => ({
        ...position,
      }),
    );
    cells = currentPositions.map((position) => ({ ...position }));
    await tick();
    if (disposed || version !== setupVersion) return;

    context = gsap.context(() => {
      cells.forEach((cell) => {
        const rectangle = rectangleRefs[cell.index];
        if (!rectangle) {
          throw new Error(
            `Missing hero mask rectangle for cell ${cell.index}.`,
          );
        }
        gsap.set(rectangle, { attr: { x: cell.x, y: cell.y } });
      });
      if (prefersReducedMotion()) return;

      runMaskAnimation();

      const containerWidth = marquee.getBoundingClientRect().width;
      const itemWidth =
        marqueeTrack.children[0]?.getBoundingClientRect().width ?? 0;
      const inlineDirection = document.documentElement.dir === "rtl" ? -1 : 1;
      const initialOffset = containerWidth
        ? ((2 * itemWidth) / containerWidth) * -100 * inlineDirection
        : -40 * inlineDirection;
      gsap.set(marqueeTrack, { xPercent: initialOffset });
      gsap.to(marqueeTrack, {
        xPercent: 0,
        duration: 5,
        ease: "none",
        repeat: -1,
      });
      gsap.to(marqueeTrack, {
        autoAlpha: 0,
        duration: 0.6,
        scrollTrigger: {
          trigger: hero,
          scroller: document.getElementById("main-content") ?? undefined,
          start: "top+=3%",
          end: "top+=5%",
          toggleActions: "play none reverse none",
          invalidateOnRefresh: true,
        },
      });
    }, hero);
  };

  void setup();
  const media = window.matchMedia("(max-width: 811px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", setup);
  reducedMotion.addEventListener("change", setup);
  return () => {
    disposed = true;
    setupVersion += 1;
    media.removeEventListener("change", setup);
    reducedMotion.removeEventListener("change", setup);
    context?.revert();
    maskTimeline?.kill();
    maskDelay?.kill();
  };
});
</script>

<section class="hero" id="home" bind:this={hero}>
	<div class="hero-heading layout-grid-inner">
		<h1 class="hero-title">
			<span>{m.hero_infinite_solutions()}</span>
			<span class="title-bold">{m.hero_one_universe()}</span>
		</h1>
		<p class="hero-intro">
			{m.home_description()}
		</p>
	</div>

	<div class="hero-art" role="presentation">
		<FloatingMeshes />
		<div
			class="mask-wrapper"
			class:mask-hidden={isMaskHidden}
			aria-hidden="true"
			onpointerenter={() => (isMaskHidden = true)}
			onpointerleave={() => (isMaskHidden = false)}
		>
			<svg class="art-mask" width="100.1%" height="100.3%" viewBox="0 0 100 100" preserveAspectRatio="none">
				<defs>
					<mask
						id="hero-mask"
						x="0"
						y="0"
						width="100"
						height="100"
						maskUnits="userSpaceOnUse"
						maskContentUnits="userSpaceOnUse"
					>
						<rect x="0" y="0" width="100" height="100" class="mask-white" />
						{#each cells as cell (cell.index)}
							<rect
								bind:this={rectangleRefs[cell.index]}
								x={cell.x}
								y={cell.y}
								width={gridWidth}
								height={gridHeight}
								class="mask-black"
							/>
						{/each}
					</mask>
				</defs>
				<rect
					x="0"
					y="0"
					width="100"
					height="100"
					class="mask-cover"
					mask="url(#hero-mask)"
				/>
			</svg>
		</div>
	</div>

	{#if isMobile}
		<p class="hero-intro-mobile">
			{m.home_description()}
		</p>
	{/if}

	<div class="infinite-container" bind:this={marquee} aria-hidden="true">
		<div class="infinite-track" bind:this={marqueeTrack}>
			{#each Array.from({ length: 5 }) as _, index (index)}
				<div class:stroke={index % 2 === 0} class="infinite-item">
					<span>{m.hero_scroll_down()}</span>
				</div>
			{/each}
		</div>
	</div>
</section>

<style>
	.hero {
		--hero-marquee-height: calc(var(--layout-column-gap) * 2);
		position: relative;
		z-index: 4;
		display: flex;
		height: 100svh;
		flex-direction: column;
		padding: calc(var(--layout-column-gap) + 3.1vw) var(--layout-margin)
			calc(var(--layout-column-gap) * 2);
		background: transparent;
		box-shadow:
			inset 0 calc(var(--layout-column-gap) + 3.2vw) 0 0 var(--canvas),
			inset calc(var(--layout-margin) * -1.05) 0 0 0 var(--canvas),
			inset 0 calc(var(--layout-column-gap) * -1.0065 * 2) 0 0 var(--canvas),
			inset calc(var(--layout-margin) * 1.05) 0 0 0 var(--canvas);
	}

	.hero-heading {
		position: relative;
		z-index: 1;
		align-items: center;
		flex: 0 1 auto;
		padding: var(--layout-column-gap) 0;
		background: var(--canvas);
		box-shadow: 0 0 0 calc(var(--layout-column-gap) * 0.04) var(--canvas);
	}

	.hero-title {
		display: flex;
		flex-direction: column;
		grid-column: 1 / 9;
		margin: 0;
		font-size: var(--text-hero);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-heading);
		line-height: var(--leading-heading);
	}

	.title-bold {
		color: var(--focus-ink);
		font-weight: var(--font-weight-bold);
	}

	.hero-intro {
		grid-column: 11 / 17;
		margin: 0;
		font-size: var(--text-lead);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-copy);
	}

	.hero-art {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		flex: 1 1 auto;
		width: 100%;
		height: 1px;
		border-radius: var(--radius-none);
		background: transparent;
		box-shadow: 0 0 0 1vw var(--canvas);
	}

	/* Keep the light on the moving artwork, behind the architectural mask. */
	.hero-art::after {
		--art-base: transparent;
		--glow-width: 54%;
		content: "";
		position: absolute;
		inset: 0;
		z-index: 1;
		pointer-events: none;
		background:
			radial-gradient(
				ellipse var(--glow-width) 82% at 55% 78%,
				color-mix(in srgb, var(--primary) 68%, transparent),
				color-mix(in srgb, var(--primary) 32%, transparent) 36%,
				transparent 64%
			),
			var(--art-base);
	}

	:global(.dark) .hero-art::after {
		--glow-width: 45%;
		--art-base: color-mix(in srgb, var(--structure) 58%, transparent);
	}

	.mask-wrapper {
		position: absolute;
		z-index: 2;
		inset: -1px;
		overflow: hidden;
		border-radius: inherit;
		transition: opacity 0.6s ease;
	}

	.mask-wrapper.mask-hidden {
		opacity: 0;
	}

	.art-mask {
		display: block;
	}

	.mask-white {
		fill: white;
	}

	.mask-black {
		fill: black;
	}

	.mask-cover {
		fill: var(--canvas);
		-webkit-mask: url(#hero-mask);
		mask: url(#hero-mask);
	}

	.infinite-container {
		position: absolute;
		z-index: 1;
		inset-inline: var(--layout-margin);
		bottom: 0;
		height: var(--hero-marquee-height);
		overflow: hidden;
		background: var(--canvas);
	}

	.infinite-track {
		display: flex;
		width: 100%;
		height: 100%;
		align-items: center;
		white-space: nowrap;
	}

	.infinite-item {
		position: relative;
		flex: 0 0 33%;
		padding: 0;
		line-height: 1;
		text-align: center;
	}

	.infinite-item span {
		position: relative;
		z-index: 1;
		display: inline-block;
		font-size: var(--text-label);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
	}

	:global(html[dir='rtl']) .infinite-item span {
		letter-spacing: 0;
	}

	.infinite-item.stroke {
		color: transparent;
		text-shadow: none;
		-webkit-text-stroke: 0.12vw color-mix(in srgb, var(--foreground) 24%, transparent);
	}

	:global(html[dir='rtl']) .infinite-item.stroke {
		color: color-mix(in srgb, var(--foreground) 32%, transparent);
		-webkit-text-stroke: 0;
	}

	.hero-intro-mobile {
		display: none;
	}

	@media (max-width: 811px) {
		.hero {
			height: 100svh;
			padding: calc(var(--layout-column-gap) + 6.5vw) var(--layout-margin)
				calc(var(--layout-column-gap) * 2);
			box-shadow:
				inset 0 calc(var(--layout-column-gap) + 6.6vw) 0 0 var(--canvas),
				inset calc(var(--layout-margin) * -1.1001) 0 0 0 var(--canvas),
				inset 0 calc(var(--layout-column-gap) * -1.04 * 2) 0 0 var(--canvas),
				inset calc(var(--layout-margin) * 1.1001) 0 0 0 var(--canvas);
		}

		.hero-heading {
			padding: var(--layout-column-gap) 0;
		}

		.hero-title {
			grid-column: 1 / -1;
			font-size: var(--text-hero);
			line-height: var(--leading-heading);
		}

		.hero-intro {
			display: none;
		}

		.hero-art {
			flex: 1 1 auto;
			min-height: 0;
			height: auto;
			border-radius: var(--radius-none);
			box-shadow: 0 0 0 2vw var(--canvas);
		}

		.hero-intro-mobile {
			display: block;
			margin: 0;
			padding-top: var(--layout-column-gap);
			background: var(--canvas);
			box-shadow: 0 0 0 calc(var(--layout-column-gap) * 0.04) var(--canvas);
			font-size: var(--text-lead);
			font-weight: var(--font-weight-medium);
			line-height: var(--leading-copy);
		}

		.infinite-item span {
			font-size: var(--text-label);
		}
	}

</style>
