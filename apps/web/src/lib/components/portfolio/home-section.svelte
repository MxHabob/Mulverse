<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import { m } from '#lib/paraglide/messages.js';
	import FloatingMeshes from './floating-meshes.svelte';

	type GridPosition = {
		index: number;
		x: number;
		y: number;
	};

	type Move = {
		index: number;
		x: number;
		y: number;
	};

	let hero: HTMLElement;
	let marquee: HTMLDivElement;
	let marqueeTrack: HTMLDivElement;
	let mask: SVGSVGElement;
	let rectangleRefs = $state<(SVGRectElement | undefined)[]>([]);
	let maskTimeline: gsap.core.Timeline | undefined;
	let maskDelay: gsap.core.Tween | undefined;
	let isMobile = $state(false);
	let cells = $state<GridPosition[]>(desktopPositions());
	let currentPositions = desktopPositions();
	let gridWidth = $state(16.67);
	let gridHeight = $state(50);

	function desktopPositions(): GridPosition[] {
		return [
			{ index: 0, x: 0, y: 50 },
			{ index: 1, x: 16.67, y: 0 },
			{ index: 2, x: 33.34, y: 0 },
			{ index: 3, x: 50.01, y: 0 },
			{ index: 4, x: 66.68, y: 50 },
			{ index: 5, x: 83.35, y: 50 },
			{ index: 6, x: 33.34, y: 50 }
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
			{ index: 10, x: 60, y: 80 }
		];
	}

	function equalPosition(first: GridPosition, second: GridPosition): boolean {
		return first.x === second.x && first.y === second.y;
	}

	function performMoves(): Move[][] {
		const groups: Move[][] = [];
		const directions = [
			{ x: -gridWidth, y: 0 },
			{ x: gridWidth, y: 0 },
			{ x: 0, y: -gridHeight },
			{ x: 0, y: gridHeight }
		];

		for (let group = 0, groupCount = Math.floor(Math.random() * 8) + 1; group < groupCount; group += 1) {
			const moves: Move[] = [];
			const moved = new Set<number>();
			const moveCount = Math.floor(Math.random() * 3) + 1;

			for (let step = 0; step < moveCount; step += 1) {
				const candidates = currentPositions.filter((position) => !moved.has(position.index));
				if (!candidates.length) break;
				const position = candidates[Math.floor(Math.random() * candidates.length)];
				for (const direction of directions) {
					const next = {
						index: position.index,
						x: Number((position.x + direction.x).toFixed(2)),
						y: Number((position.y + direction.y).toFixed(2))
					};
					if (
						next.x <= -0.5 ||
						next.x >= 90 ||
						next.y <= -0.5 ||
						next.y >= 90 ||
						currentPositions.some((other) => other.index !== position.index && equalPosition(other, next))
					) {
						continue;
					}

					currentPositions[position.index] = next;
					moves.push(next);
					moved.add(position.index);
					break;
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
			id: 'hero-mask-movement',
			onComplete: runMaskAnimation
		});
		groups.forEach((group, groupIndex) => {
			group.forEach((move, moveIndex) => {
				const position = groupIndex === 0 && moveIndex === 0 ? 2 : moveIndex === 0 ? '>' : '<';
				const rectangle = rectangleRefs[move.index];
				if (!rectangle) {
					throw new Error(`Missing hero mask rectangle for cell ${move.index}.`);
				}
				maskTimeline?.to(
					rectangle,
					{
						attr: { x: move.x, y: move.y },
						duration: 1,
						ease: 'power2.inOut'
					},
					position
				);
			});
		});
	}

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);
		let context: gsap.Context | undefined;
		const setup = async (): Promise<void> => {
			context?.revert();
			maskTimeline?.kill();
			maskDelay?.kill();
			isMobile = window.matchMedia('(max-width: 811px)').matches;
			gridWidth = isMobile ? 20 : 16.67;
			gridHeight = isMobile ? 20 : 50;
			currentPositions = (isMobile ? mobilePositions() : desktopPositions()).map((position) => ({ ...position }));
			cells = currentPositions.map((position) => ({ ...position }));
			await tick();
			cells.forEach((cell) => {
				const rectangle = rectangleRefs[cell.index];
				if (!rectangle) {
					throw new Error(`Missing hero mask rectangle for cell ${cell.index}.`);
				}
				gsap.set(rectangle, { attr: { x: cell.x, y: cell.y } });
			});

			const activeContext = gsap.context(() => {}, hero);
			context = activeContext;
			activeContext.add(() => {
				runMaskAnimation();
				const containerWidth = marquee.getBoundingClientRect().width;
				const itemWidth = marqueeTrack.children[0]?.getBoundingClientRect().width ?? 0;
				const inlineDirection = document.documentElement.dir === 'rtl' ? -1 : 1;
				const initialOffset = containerWidth
					? ((2 * itemWidth) / containerWidth) * -100 * inlineDirection
					: -40 * inlineDirection;
				gsap.set(marqueeTrack, { xPercent: initialOffset });
				gsap.to(marqueeTrack, { xPercent: 0, duration: 5, ease: 'none', repeat: -1 });
				gsap.to(marquee, {
					autoAlpha: 0,
					duration: 0.6,
					scrollTrigger: {
						trigger: hero,
						scroller: document.getElementById('main-content') ?? undefined,
						start: 'top+=3%',
						end: 'top+=5%',
						toggleActions: 'play none reverse none'
					}
				});
			});
		};

		void setup();
		const media = window.matchMedia('(max-width: 811px)');
		media.addEventListener('change', setup);
		return () => {
			media.removeEventListener('change', setup);
			context?.revert();
			maskTimeline?.kill();
			maskDelay?.kill();
		};
	});

	function handlePointerEnter(): void {
		gsap.to(mask, { autoAlpha: 0, duration: 0.5, overwrite: 'auto' });
	}

	function handlePointerLeave(): void {
		gsap.to(mask, { autoAlpha: 1, duration: 0.5, overwrite: 'auto' });
	}
</script>

<section class="hero" id="home" bind:this={hero}>
	<div class="hero-heading layout-grid-inner">
		<div class="hero-title">
			<h2>{m.hero_infinite_solutions()}</h2>
			<h2 class="title-bold">{m.hero_one_universe()}</h2>
		</div>
		<h6 class="hero-intro">
			{m.home_description()}
		</h6>
	</div>

	<div
		class="hero-art"
		role="presentation"
		onmouseenter={handlePointerEnter}
		onmouseleave={handlePointerLeave}
	>
		<FloatingMeshes />
		<div class="mask-wrapper">
			<svg
				bind:this={mask}
				class="art-mask"
				width="100%"
				height="100%"
				viewBox="0 0 100 100"
				preserveAspectRatio="none"
				aria-hidden="true"
			>
				<defs>
					<mask id="hero-mask">
						<rect x="0" y="0" width="100%" height="100.3%" class="mask-white" />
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
				<rect x="0" y="0" width="100%" height="100.3%" class="mask-cover" mask="url(#hero-mask)" />
			</svg>
		</div>
	</div>

	{#if isMobile}
		<h6 class="hero-intro-mobile">
			{m.home_description()}
		</h6>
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
		position: relative;
		z-index: 4;
		display: flex;
		height: 100svh;
		flex-direction: column;
		padding: var(--portfolio-layout-padding-block) var(--portfolio-layout-margin);
		background: transparent;
		box-shadow:
			inset 0 var(--portfolio-layout-padding-block) 0 0 var(--portfolio-surface),
			inset calc(var(--portfolio-layout-margin) * -1.05) 0 0 0 var(--portfolio-surface),
			inset 0 calc(var(--portfolio-layout-padding-block) * -1.0065) 0 0 var(--portfolio-surface),
			inset calc(var(--portfolio-layout-margin) * 1.05) 0 0 0 var(--portfolio-surface);
	}

	.hero-heading {
		position: relative;
		z-index: 1;
		align-items: center;
		flex: 0 1 auto;
		padding: calc(var(--portfolio-nav-height) + var(--portfolio-layout-padding-block) * 0.25) 0
			var(--portfolio-layout-padding-block);
		background: var(--portfolio-surface);
		box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.04) var(--portfolio-surface);
	}

	.hero-title {
		display: flex;
		flex-direction: column;
		grid-column: 1 / 9;
	}

	.hero-title h2 {
		margin: 0;
		font-size: var(--portfolio-type-hero);
		font-weight: var(--portfolio-weight-medium);
		letter-spacing: var(--portfolio-tracking-heading);
		line-height: var(--portfolio-leading-heading);
	}

	.title-bold {
		font-weight: var(--portfolio-weight-bold);
	}

	.hero-intro {
		grid-column: 11 / 17;
		margin: 0;
		font-size: var(--portfolio-type-lead);
		font-weight: var(--portfolio-weight-medium);
		line-height: var(--portfolio-leading-copy);
	}

	.hero-art {
		position: relative;
		isolation: isolate;
		flex: 1 1 auto;
		width: 100%;
		height: 1px;
		border-radius: var(--portfolio-layout-columns-gap, 1.3888888889vw);
		background: transparent;
		box-shadow: 0 0 0 1vw var(--portfolio-surface);
	}

	.mask-wrapper {
		position: absolute;
		z-index: 4;
		inset: 0;
		width: 100.1%;
		height: 100%;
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
		fill: var(--portfolio-surface);
		-webkit-mask: url(#hero-mask);
		mask: url(#hero-mask);
	}

	.infinite-container {
		position: absolute;
		z-index: 1;
		inset-inline: var(--portfolio-layout-margin);
		bottom: 0;
		height: calc(var(--portfolio-layout-columns-gap, 20px) * 2);
		overflow: hidden;
		background: var(--portfolio-surface);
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
		font-size: var(--portfolio-type-label);
		letter-spacing: var(--portfolio-tracking-label);
		text-transform: uppercase;
	}

	.infinite-item.stroke {
		color: transparent;
		text-shadow: none;
		-webkit-text-stroke: 0.12vw rgb(0 0 0 / 20%);
	}

	.hero-intro-mobile {
		display: none;
	}

	@media (max-width: 811px) {
		.hero {
			height: 100svh;
			padding-bottom: var(--portfolio-layout-padding-block);
			box-shadow:
				inset 0 var(--portfolio-layout-padding-block) 0 0 var(--portfolio-surface),
				inset calc(var(--portfolio-layout-margin) * -1.1001) 0 0 0 var(--portfolio-surface),
				inset 0 calc(var(--portfolio-layout-padding-block) * -1.04) 0 0 var(--portfolio-surface),
				inset calc(var(--portfolio-layout-margin) * 1.1001) 0 0 0 var(--portfolio-surface);
		}

		.hero-heading {
			padding: calc(var(--portfolio-nav-height) + var(--portfolio-layout-padding-block) * 0.25) 0
				var(--portfolio-layout-padding-block);
		}

		.hero-title {
			grid-column: 1 / -1;
		}

		.hero-title h2 {
			font-size: var(--portfolio-type-hero);
			line-height: var(--portfolio-leading-heading);
		}

		.hero-intro {
			display: none;
		}

		.hero-art {
			flex: 1 1 auto;
			box-shadow: 0 0 0 2vw var(--portfolio-surface);
			border-radius: calc(var(--portfolio-layout-columns-gap, 44px) * 0.5);
		}

		.hero-intro-mobile {
			display: block;
			margin: 0;
			padding-top: var(--portfolio-layout-columns-gap);
			background: var(--portfolio-surface);
			box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.04) var(--portfolio-surface);
			font-size: var(--portfolio-type-lead);
			font-weight: var(--portfolio-weight-medium);
			line-height: var(--portfolio-leading-copy);
		}

		.infinite-container {
			height: calc(var(--portfolio-layout-columns-gap, 44px) * 2);
		}

		.infinite-item span {
			font-size: var(--portfolio-type-label);
		}
	}

</style>
