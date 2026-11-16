<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import { m } from '#lib/paraglide/messages.js';
	import FloatingMeshes from './floating-meshes.svelte';

	let hero: HTMLElement;
	let marquee: HTMLDivElement;
	let marqueeTrack: HTMLDivElement;
	let isMobile = $state(false);

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);
		let context: gsap.Context | undefined;
		const setup = (): void => {
			context?.revert();
			isMobile = window.matchMedia('(max-width: 811px)').matches;

			context = gsap.context(() => {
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
			}, hero);
		};

		setup();
		const media = window.matchMedia('(max-width: 811px)');
		media.addEventListener('change', setup);
		return () => {
			media.removeEventListener('change', setup);
			context?.revert();
		};
	});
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

	<div class="hero-art" role="presentation">
		<FloatingMeshes />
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
		--hero-marquee-height: calc(var(--portfolio-layout-columns-gap) * 2);
		position: relative;
		z-index: 4;
		display: flex;
		height: 100svh;
		flex-direction: column;
		padding: calc(var(--portfolio-layout-columns-gap) + 3.1vw) var(--portfolio-layout-margin)
			calc(var(--portfolio-layout-columns-gap) * 2);
		background: transparent;
		box-shadow:
			inset 0 calc(var(--portfolio-layout-columns-gap) + 3.2vw) 0 0 var(--portfolio-surface),
			inset calc(var(--portfolio-layout-margin) * -1.05) 0 0 0 var(--portfolio-surface),
			inset 0 calc(var(--portfolio-layout-columns-gap) * -1.0065 * 2) 0 0 var(--portfolio-surface),
			inset calc(var(--portfolio-layout-margin) * 1.05) 0 0 0 var(--portfolio-surface);
	}

	.hero-heading {
		position: relative;
		z-index: 1;
		align-items: center;
		flex: 0 1 auto;
		padding: var(--portfolio-layout-columns-gap) 0;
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

	.infinite-container {
		position: absolute;
		z-index: 1;
		inset-inline: var(--portfolio-layout-margin);
		bottom: 0;
		height: var(--hero-marquee-height);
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
			padding: calc(var(--portfolio-layout-columns-gap) + 6.5vw) var(--portfolio-layout-margin)
				calc(var(--portfolio-layout-columns-gap) * 2);
			box-shadow:
				inset 0 calc(var(--portfolio-layout-columns-gap) + 6.6vw) 0 0 var(--portfolio-surface),
				inset calc(var(--portfolio-layout-margin) * -1.1001) 0 0 0 var(--portfolio-surface),
				inset 0 calc(var(--portfolio-layout-columns-gap) * -1.04 * 2) 0 0 var(--portfolio-surface),
				inset calc(var(--portfolio-layout-margin) * 1.1001) 0 0 0 var(--portfolio-surface);
		}

		.hero-heading {
			padding: var(--portfolio-layout-columns-gap) 0;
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
			min-height: 0;
			height: auto;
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

		.infinite-item span {
			font-size: var(--portfolio-type-label);
		}
	}

</style>
