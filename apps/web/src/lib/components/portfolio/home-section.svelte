<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import FloatingMeshes from './floating-meshes.svelte';
	import { reveal, revealWords } from './motion.js';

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
	let art: HTMLDivElement;
	let marquee: HTMLDivElement;
	let marqueeTrack: HTMLDivElement;
	let mask: SVGSVGElement;
	let rectangleRefs = $state<SVGRectElement[]>([]);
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

	function runMaskAnimation(context: gsap.Context): void {
		const groups = performMoves();
		if (!groups.length) {
			context.add(() => gsap.delayedCall(2, () => runMaskAnimation(context)));
			return;
		}

		context.add(() => {
			const timeline = gsap.timeline({
				id: 'hero-mask-movement',
				onComplete: () => runMaskAnimation(context)
			});
			groups.forEach((group, groupIndex) => {
				group.forEach((move, moveIndex) => {
					const position = groupIndex === 0 && moveIndex === 0 ? 2 : moveIndex === 0 ? '>' : '<';
					timeline.to(
						rectangleRefs[move.index],
						{
							attr: { x: move.x, y: move.y },
							duration: 1,
							ease: 'power2.inOut'
						},
						position
					);
				});
			});
			return timeline;
		});
	}

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);
		let context: gsap.Context | undefined;
		const setup = async (): Promise<void> => {
			context?.revert();
			isMobile = window.matchMedia('(max-width: 811px)').matches;
			gridWidth = isMobile ? 20 : 16.67;
			gridHeight = isMobile ? 20 : 50;
			currentPositions = (isMobile ? mobilePositions() : desktopPositions()).map((position) => ({ ...position }));
			cells = currentPositions.map((position) => ({ ...position }));
			await tick();
			rectangleRefs.forEach((rectangle, index) => {
				gsap.set(rectangle, { attr: { x: cells[index].x, y: cells[index].y } });
			});

			const activeContext = gsap.context(() => {}, hero);
			context = activeContext;
			activeContext.add(() => {
				runMaskAnimation(activeContext);
				const containerWidth = marquee.getBoundingClientRect().width;
				const itemWidth = marqueeTrack.children[0]?.getBoundingClientRect().width ?? 0;
				const initialOffset = containerWidth ? ((2 * itemWidth) / containerWidth) * -100 : -40;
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
		};
	});

	function handlePointerEnter(): void {
		gsap.to(mask, { autoAlpha: 0, duration: 0.5, overwrite: 'auto' });
		gsap.to(marquee, { autoAlpha: 0, duration: 0.5, overwrite: 'auto' });
	}

	function handlePointerLeave(): void {
		gsap.to(mask, { autoAlpha: 1, duration: 0.5, overwrite: 'auto' });
		gsap.to(marquee, { autoAlpha: 1, duration: 0.5, overwrite: 'auto' });
	}
</script>

<section class="hero" id="home" bind:this={hero}>
	<div class="hero-heading page-grid">
		<div class="hero-title" use:revealWords>
			<h1>
				<span class="title-line"><span data-word>Remarkable</span></span>
				<span class="title-line title-bold"><span data-word>Virtual Experiences</span></span>
			</h1>
		</div>
		<p class="hero-intro" use:reveal>
			With years of experience, I create immersive digital environments that elevate your virtual
			presence. Join me in redefining digital interaction.
		</p>
	</div>

	<div
		class="hero-art"
		bind:this={art}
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
		<div class="hero-art-label"><span>INTERACTIVE WORLDS</span><span>SCROLL TO EXPLORE ↓</span></div>
	</div>

	{#if isMobile}
		<p class="hero-intro-mobile" use:reveal>
			With years of experience, I create immersive digital environments that elevate your virtual
			presence. Join me in redefining digital interaction.
		</p>
	{/if}

	<div class="infinite-container" bind:this={marquee} aria-hidden="true">
		<div class="infinite-track" bind:this={marqueeTrack}>
			{#each Array.from({ length: 5 }) as _, index (index)}
				<span class:stroke={index % 2 === 0}>Scroll Down</span>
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
		overflow: hidden;
		padding: calc(var(--page-gutter) + 3.1vw) var(--page-gutter) calc(var(--page-gutter) * 2);
		background: transparent;
		box-shadow:
			inset 0 calc(var(--layout-columns-gap) + 3.2vw) 0 0 #f0f4f1,
			inset calc(var(--layout-margin) * -1.05) 0 0 0 #f0f4f1,
			inset 0 calc(var(--layout-columns-gap) * -1.0065 * 2) 0 0 #f0f4f1,
			inset calc(var(--layout-margin) * 1.05) 0 0 0 #f0f4f1;
	}

	.hero-heading {
		position: relative;
		z-index: 1;
		align-items: center;
		flex: 0 0 auto;
		padding: var(--layout-columns-gap) 0;
		background: #f0f4f1;
	}

	.hero-title {
		grid-column: 1 / 9;
		overflow: hidden;
	}

	.hero-title h1 {
		margin: 0;
		font-size: clamp(2.8rem, 4.7vw, 5rem);
		font-weight: 500;
		letter-spacing: -0.065em;
		line-height: 1.05;
	}

	.title-line {
		display: block;
		overflow: hidden;
		perspective: 1000px;
	}

	.title-line [data-word] {
		display: block;
		transform-origin: left center;
	}

	.title-bold {
		font-weight: 750;
	}

	.hero-intro {
		grid-column: 11 / 17;
		max-width: 27rem;
		margin: 0;
		font-size: clamp(0.85rem, 1.15vw, 1.1rem);
		line-height: 1.45;
	}

	.hero-art {
		position: relative;
		flex: 1 1 auto;
		width: 100%;
		min-height: 0;
		border-radius: var(--layout-columns-gap, 1.3888888889vw);
		background: #111;
		box-shadow: 0 0 0 1vw #f0f4f1;
		isolation: isolate;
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
		fill: #f0f4f1;
		-webkit-mask: url(#hero-mask);
		mask: url(#hero-mask);
	}

	.hero-art-label {
		position: absolute;
		z-index: 5;
		right: clamp(1rem, 2.5vw, 2.5rem);
		bottom: clamp(1rem, 2.5vw, 2.5rem);
		left: clamp(1rem, 2.5vw, 2.5rem);
		display: flex;
		justify-content: space-between;
		color: rgb(240 244 241 / 75%);
		font-size: 0.67rem;
		letter-spacing: 0.12em;
		pointer-events: none;
	}

	.infinite-container {
		position: absolute;
		z-index: 6;
		right: var(--page-gutter);
		bottom: 0;
		left: var(--page-gutter);
		height: calc(var(--layout-columns-gap, 20px) * 2);
		overflow: hidden;
		background: #f0f4f1;
	}

	.infinite-track {
		display: flex;
		width: max-content;
		height: 100%;
		align-items: center;
		gap: clamp(2rem, 5vw, 5rem);
		white-space: nowrap;
	}

	.infinite-track span {
		font-size: clamp(1rem, 1.4vw, 1.5rem);
		font-weight: 650;
		letter-spacing: 0.02em;
	}

	.infinite-track .stroke {
		color: transparent;
		-webkit-text-stroke: 1px #28282b;
	}

	.hero-intro-mobile {
		display: none;
	}

	@media (max-width: 811px) {
		.hero {
			height: 100svh;
			padding-top: calc(var(--page-gutter) + 6.5vw);
			padding-bottom: calc(var(--page-gutter) * 2);
			box-shadow:
				inset 0 calc(var(--layout-columns-gap) + 6.6vw) 0 0 #f0f4f1,
				inset calc(var(--layout-margin) * -1.1001) 0 0 0 #f0f4f1,
				inset 0 calc(var(--layout-columns-gap) * -1.04 * 2) 0 0 #f0f4f1,
				inset calc(var(--layout-margin) * 1.1001) 0 0 0 #f0f4f1;
		}

		.hero-heading {
			padding: var(--layout-columns-gap) 0;
		}

		.hero-title {
			grid-column: 1 / -1;
		}

		.hero-title h1 {
			font-size: clamp(2.5rem, 9.4vw, 4.2rem);
			line-height: 1.12;
		}

		.hero-intro {
			display: none;
		}

		.hero-art {
			flex: 1 1 auto;
			box-shadow: 0 0 0 2vw #f0f4f1;
			border-radius: calc(var(--layout-columns-gap, 44px) * 0.5);
		}

		.hero-intro-mobile {
			display: block;
			margin: 1rem 0 0;
			background: #f0f4f1;
			font-size: 0.82rem;
			line-height: 1.45;
		}

		.infinite-container {
			height: calc(var(--layout-columns-gap, 44px) * 2);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.infinite-track {
			transform: none !important;
		}
	}
</style>
