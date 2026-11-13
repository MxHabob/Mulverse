<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import { featuredProjects, portfolioProjects } from './portfolio-data.js';

	type Props = {
		allProjects?: boolean;
	};

	let { allProjects = false }: Props = $props();
	let projects = $derived(allProjects ? portfolioProjects : featuredProjects);
	let titleText = $derived(allProjects ? 'All Projects' : 'Selected Projects');
	let titleCharacters = $derived(
		[...titleText].map((character) => (character === ' ' ? '\u00a0' : character))
	);
	let isMobile = $state(false);
	let root: HTMLElement;
	let canvasRefs: (HTMLDivElement | undefined)[] = [];

	function revealTitle(node: HTMLElement) {
		const observer = new IntersectionObserver(([entry]) => {
			if (entry.boundingClientRect.top > 0) {
				node.classList.toggle('visible', entry.isIntersecting);
			}
		});
		observer.observe(node);

		return {
			destroy() {
				observer.disconnect();
			}
		};
	}

	function projectButton(node: HTMLAnchorElement) {
		const ball = node.querySelector<HTMLElement>('.ball');
		if (!ball) return;

		let relX = 0;
		let relY = 0;

		const onMouseEnter = (event: MouseEvent): void => {
			const bounds = node.getBoundingClientRect();
			if (!bounds.width) return;

			relY = event.clientY < bounds.top + bounds.height / 2 ? 0 : 100;
			relX = ((event.pageX - bounds.left) / bounds.width) * 100;
			gsap.set(ball, { top: `${relY}%`, left: `${relX}%` });
		};
		const onMouseLeave = (): void => {
			gsap.to(ball, {
				duration: 0.6,
				top: `${relY}%`,
				left: `${relX}%`,
				ease: 'cubic-bezier(.4,0,.1,1)'
			});
		};

		node.addEventListener('mouseenter', onMouseEnter);
		node.addEventListener('mouseleave', onMouseLeave);

		return {
			destroy() {
				node.removeEventListener('mouseenter', onMouseEnter);
				node.removeEventListener('mouseleave', onMouseLeave);
				gsap.killTweensOf(ball);
			}
		};
	}

	function registerCanvas(node: HTMLDivElement, index: number) {
		canvasRefs[index] = node;
		return {
			destroy() {
				canvasRefs[index] = undefined;
			}
		};
	}

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);
		const media = window.matchMedia('(max-width: 811px)');
		const main = document.querySelector<HTMLElement>('#main-content');
		let context: gsap.Context | undefined;
		let readyObserver: MutationObserver | undefined;
		let disposed = false;

		const setupProjectAnimations = (): void => {
			context?.revert();
			context = gsap.context(() => {
				canvasRefs.slice(0, -1).forEach((canvas, index) => {
					if (!canvas) return;
					gsap.set(canvas, { yPercent: 0 });
					gsap
						.timeline({
							scrollTrigger: {
								id: `projectRef-${index}`,
								trigger: root,
								start: `top+=${window.innerHeight * index}`,
								end: () =>
									`+=${(canvasRefs.length - (allProjects ? 2 : 1)) * window.innerHeight}`,
								scrub: true,
								scroller: document.querySelector('main') ?? undefined,
								invalidateOnRefresh: true
							}
						})
						.to(canvas, { yPercent: 100, stagger: 1 });
				});
			}, root);
			ScrollTrigger.refresh();
		};

		const onResize = (): void => {
			isMobile = media.matches;
			void tick().then(() => {
				if (!disposed && main?.dataset.projectsReady === 'true') setupProjectAnimations();
			});
		};

		const setupWhenReady = (): void => {
			if (disposed || main?.dataset.projectsReady !== 'true') return;
			readyObserver?.disconnect();
			void tick().then(() => {
				if (!disposed) setupProjectAnimations();
			});
		};

		isMobile = media.matches;
		if (main?.dataset.projectsReady === 'true') {
			setupWhenReady();
		} else if (main) {
			readyObserver = new MutationObserver(setupWhenReady);
			readyObserver.observe(main, {
				attributes: true,
				attributeFilter: ['data-projects-ready']
			});
		}
		window.addEventListener('resize', onResize, { passive: true });

		return () => {
			disposed = true;
			window.removeEventListener('resize', onResize);
			readyObserver?.disconnect();
			context?.revert();
		};
	});
</script>

<section
	class={`titleContainer ${allProjects ? 'allProjectsTitleContainer layout-block-inner' : 'layout-grid-inner'}`}
>
	<h1 class={`title ${allProjects ? 'allProjectsTitle' : ''}`} aria-label={titleText}>
		{#if allProjects}
			{titleText}
		{:else}
			<span class="titleReveal" use:revealTitle aria-hidden="true">
				{#each titleCharacters as character, index}
					<span class="char" style={`--i: ${index}`}>{character}</span>
				{/each}
			</span>
		{/if}
	</h1>
</section>

<section class="root layout-block-inner" bind:this={root}>
	<div class="innerContainer">
		{#each projects as project, index (project.id)}
			{@const isLast = index === projects.length - 1}
			{@const wrapHeight = isMobile
				? isLast
					? 100
					: 200 + 100 * index
				: isLast
					? 200
					: 200 + 100 * index}
			{@const wrapTop = index === 0 ? 0 : isMobile ? -50 : -100}
			<a
				class="card"
				href={`/projects/${project.id}`}
				id={project.id}
				aria-label={`Go ${project.title}`}
				data-sveltekit-noscroll
			>
				<div
					class={`projectsWrap ${allProjects ? 'allProjectsWrap' : ''}`}
					style={`height: ${wrapHeight}svh; top: ${wrapTop}svh`}
				>
					<div class="container layout-grid-inner">
						<div class="projectsDetails">
							<h6 class="h6">{project.date}</h6>
							<h3 class="h3">{project.title}</h3>
						</div>
						<div class="imageContainer">
							<img src={project.image} alt={project.title} loading="lazy" />
						</div>
					</div>
				</div>
				<div class="canvas" use:registerCanvas={index}>
					<img
						class:firstCard={index === 0}
						class:lastCard={isLast}
						src={project.image}
						alt={project.title}
						loading="eager"
						fetchpriority="high"
					/>
				</div>
			</a>
		{/each}

		{#if !allProjects}
			<div class="buttonContainer">
				<a
					class="btnPosnawr"
					href="/projects"
					aria-label="ALL PROJECTS"
					data-sveltekit-noscroll
					use:projectButton
				>
					<span class="labelClassic">ALL PROJECTS</span>
					<svg class="arrowClassic" viewBox="0 0 26 27" aria-hidden="true">
						<path
							d="M23.2338 12.28L14.7538 20.8V0.239998H11.3538V20.76L2.87375 12.28L0.59375 14.56L13.0738 27L25.5138 14.56L23.2338 12.28Z"
						/>
					</svg>
					<span class="ball" aria-hidden="true"></span>
				</a>
			</div>
		{/if}
	</div>
</section>

<style>
	.titleContainer {
		align-items: center;
		background-color: var(--portfolio-white);
		padding-top: 0;
		padding-bottom: 0;
	}

	.titleContainer.allProjectsTitleContainer {
		position: relative;
		display: block;
		width: 100%;
		padding-top: calc(var(--portfolio-layout-columns-gap) * 4);
		padding-bottom: var(--portfolio-layout-columns-gap);
	}

	.title {
		grid-column: 1 / 10;
		margin: 0;
		padding-bottom: var(--portfolio-layout-columns-gap);
		font-size: 6.7vw;
		font-weight: 550;
		line-height: 120%;
	}

	.title.allProjectsTitle {
		position: relative;
		grid-column: auto;
		width: max-content;
		padding-bottom: 0;
	}

	.titleReveal {
		display: inline-block;
	}

	.char {
		display: inline-block;
		overflow: hidden;
		opacity: 0;
		transform: translateY(20%);
	}

	.titleReveal:global(.visible) > .char {
		transition: 0.45s ease-in-out all;
		transition-delay: calc(50ms * var(--i));
		opacity: 1;
		transform: translateY(0);
	}

	.root {
		position: relative;
		display: block;
		width: 100%;
		padding-top: 0;
		padding-bottom: 0;
		contain: paint;
		box-shadow:
			inset 0 0 0 0 var(--portfolio-white),
			inset calc(var(--portfolio-layout-margin) * -1.0065) 0 0 0 var(--portfolio-white),
			inset 0 0 0 0 var(--portfolio-white),
			inset calc(var(--portfolio-layout-margin) * 1.0065) 0 0 0 var(--portfolio-white);
	}

	.innerContainer {
		width: 100%;
		display: block;
		border-radius: var(--portfolio-layout-columns-gap);
		box-shadow: 0 0 0 var(--portfolio-layout-columns-gap) var(--portfolio-white);
	}

	.card {
		position: relative;
		display: block;
		width: 100%;
		height: 100svh;
		padding: 0;
		contain: paint;
		cursor: pointer;
	}

	.card:hover .projectsDetails > h6,
	.card:hover .projectsDetails > h3 {
		color: var(--portfolio-ink);
		text-shadow: 0.1vw 0.1vw 0.1vw var(--portfolio-white);
	}

	.card:hover .canvas {
		will-change: transform;
		opacity: 0.85;
	}

	.card:hover .imageContainer > img {
		opacity: 1;
	}

	.projectsWrap {
		position: absolute;
		z-index: 1;
		left: 0;
		right: 0;
		width: 100%;
		will-change: transform;
		pointer-events: none;
	}

	.projectsWrap.allProjectsWrap {
		z-index: 2;
	}

	.container {
		position: sticky;
		top: 0;
		width: 100%;
		height: 100svh;
		align-items: center;
		transform: translateZ(0);
	}

	.projectsDetails {
		display: flex;
		grid-column: 2 / 9;
		flex-direction: column;
		gap: var(--portfolio-layout-columns-gap);
	}

	.projectsDetails > h6,
	.projectsDetails > h3 {
		margin: 0;
		color: var(--portfolio-white);
		text-shadow: none;
		transition: all 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	.projectsDetails h6 {
		font-size: 1.5vw;
		font-weight: 550;
		line-height: 140%;
	}

	.projectsDetails h3 {
		font-size: 3.8vw;
		font-weight: 550;
		line-height: 130%;
	}

	.imageContainer {
		position: absolute;
		grid-column: 9 / 17;
		width: 100%;
		aspect-ratio: 1920 / 900;
		border-radius: var(--portfolio-layout-columns-gap);
	}

	.imageContainer > img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border-radius: calc(var(--portfolio-layout-columns-gap) * 0.5);
		box-shadow: 0 0 0 0.01vw rgb(40 40 43 / 30%);
		opacity: 0.65;
		transition: opacity 0.6s cubic-bezier(0.4, 0, 0.1, 1);
		object-fit: fill;
	}

	.canvas {
		position: absolute;
		inset: 0;
		will-change: transform;
		opacity: 0.4;
		transition: opacity 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	.canvas > img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border-radius: 0 !important;
		object-fit: cover;
	}

	.canvas > img.firstCard {
		border-top-left-radius: var(--portfolio-layout-columns-gap) !important;
		border-top-right-radius: var(--portfolio-layout-columns-gap) !important;
	}

	.canvas > img.lastCard {
		border-bottom-left-radius: var(--portfolio-layout-columns-gap) !important;
		border-bottom-right-radius: var(--portfolio-layout-columns-gap) !important;
	}

	.buttonContainer {
		display: flex;
		width: 100%;
		justify-content: center;
		padding: calc(var(--portfolio-layout-columns-gap) * 4) 0
			var(--portfolio-layout-columns-gap);
		background-color: var(--portfolio-white);
		box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.07) var(--portfolio-white);
	}

	.btnPosnawr {
		position: relative;
		display: flex;
		height: 2.5vw;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		gap: calc(var(--portfolio-layout-columns-gap) / 2);
		border-radius: 9vw;
		background-color: #f9f9f9;
		padding: 0 1.25vw;
		box-shadow:
			0 0.32vw 0.52vw rgb(0 0 0 / 4%),
			0 0.12vw 0.22vw rgb(0 0 0 / 4%);
	}

	.labelClassic {
		z-index: 2;
		font-size: 0.85vw;
		font-weight: 550;
		line-height: 46%;
		transition: all 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	.arrowClassic {
		position: absolute;
		z-index: 2;
		right: calc(var(--portfolio-layout-columns-gap) * -0.8);
		width: 0.6vw;
		height: 0.6vw;
		fill: var(--portfolio-ink);
		stroke: var(--portfolio-ink);
		transform: rotate(-90deg);
		transition: all 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	.ball {
		position: absolute;
		z-index: 1;
		display: block;
		width: 0;
		height: 0;
		border-radius: 40vw;
		background-color: #f2ffbd;
		transform: translate(-50%, -50%);
		transition:
			width 0.6s cubic-bezier(0.4, 0, 0.1, 1),
			height 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	.btnPosnawr:hover .ball {
		z-index: 1;
		width: 25vw;
		height: 25vw;
	}

	.btnPosnawr:hover .labelClassic {
		transform: translate3d(calc(var(--portfolio-layout-columns-gap) * -0.4), 0, 0);
	}

	.btnPosnawr:hover .arrowClassic {
		transform: translate3d(calc(var(--portfolio-layout-columns-gap) * -1.3), 0, 0)
			rotate(-90deg);
	}

	@media (max-width: 811px) {
		.title {
			grid-column: 1 / 7;
			font-size: 9.4vw;
			line-height: 130%;
		}

		.root {
			box-shadow:
				0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.5) var(--portfolio-white),
				inset calc(var(--portfolio-layout-margin) * -1.0065) 0 0 0 var(--portfolio-white),
				inset calc(var(--portfolio-layout-margin) * 1.0065) 0 0 0 var(--portfolio-white);
		}

		.innerContainer {
			display: flex;
			flex-direction: column;
			gap: var(--portfolio-layout-columns-gap);
			border-radius: calc(var(--portfolio-layout-columns-gap) * 0.5);
			box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.5) var(--portfolio-white);
		}

		.card {
			height: 50svh;
			border-radius: calc(var(--portfolio-layout-columns-gap) * 0.5);
			box-shadow: 0 0 0 var(--portfolio-layout-columns-gap) var(--portfolio-white);
		}

		.container {
			height: 50svh;
		}

		.projectsDetails {
			position: absolute;
			width: 100%;
			height: 100%;
			align-items: center;
			justify-content: flex-end;
			gap: calc(var(--portfolio-layout-columns-gap) * 0.5);
			grid-column: auto;
			margin-bottom: calc(var(--portfolio-layout-columns-gap) * 2);
		}

		.projectsDetails h6 {
			font-size: 3.4vw;
			line-height: 140%;
		}

		.projectsDetails h3 {
			font-size: 7vw;
			line-height: 130%;
		}

		.imageContainer {
			top: 50%;
			left: 50%;
			width: 83%;
			transform: translate(-50%, -50%);
		}

		.imageContainer > img {
			border-radius: calc(var(--portfolio-layout-columns-gap) * 0.25);
		}

		.canvas > img.firstCard {
			border-top-left-radius: calc(var(--portfolio-layout-columns-gap) * 0.5) !important;
			border-top-right-radius: calc(var(--portfolio-layout-columns-gap) * 0.5) !important;
		}

		.canvas > img.lastCard {
			border-bottom-left-radius: calc(var(--portfolio-layout-columns-gap) * 0.5) !important;
			border-bottom-right-radius: calc(var(--portfolio-layout-columns-gap) * 0.5) !important;
		}

		.btnPosnawr {
			height: 9vw;
			padding: 0 4vw;
		}

		.labelClassic {
			font-size: 2.8vw;
			line-height: 100%;
		}

		.arrowClassic {
			width: 2vw;
			height: 2vw;
		}

		.btnPosnawr:hover .ball {
			width: 80vw;
			height: 80vw;
		}

		.btnPosnawr:hover .labelClassic {
			transform: translate3d(calc(var(--portfolio-layout-columns-gap) * -0.3), 0, 0);
		}

		.btnPosnawr:hover .arrowClassic {
			transform: translate3d(calc(var(--portfolio-layout-columns-gap) * -1.2), 0, 0)
				rotate(-90deg);
		}
	}
</style>
