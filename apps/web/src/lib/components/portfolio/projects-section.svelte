<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import { featuredProducts, products, type ProductId } from '@mulverse/content/products';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		allProjects?: boolean;
	};

	let { allProjects = false }: Props = $props();
	let projects = $derived(allProjects ? products : featuredProducts);
	const productCategories: Record<ProductId, () => string> = {
		authen: () => m.authen_category(),
		'aqar-desk': () => m.aqar_desk_category(),
		orbis: () => m.orbis_category(),
		pharsy: () => m.pharsy_category(),
		safar: () => m.safar_category(),
		painfx: () => m.painfx_category()
	};
	let titleText = $derived(allProjects ? m.all_products() : m.featured_work());
	let titleCharacters = $derived(
		[...titleText].map((character) => (character === ' ' ? '\u00a0' : character))
	);
	let isMobile = $state(false);
	let root = $state<HTMLElement>();
	let featuredGrid = $state<HTMLDivElement>();
	let canvasRefs: (HTMLDivElement | undefined)[] = [];
	let featuredCardRefs: (HTMLAnchorElement | undefined)[] = [];

	function revealTitle(node: HTMLElement) {
		node.classList.add('reveal-ready');
		const observer = new IntersectionObserver(
			([entry]) => node.classList.toggle('visible', entry.isIntersecting),
			{ threshold: 0.25 }
		);
		observer.observe(node);

		return {
			destroy() {
				observer.disconnect();
			}
		};
	}

	function productTilt(node: HTMLAnchorElement) {
		const image = node.querySelector<HTMLElement>('.featured-image');
		if (!image) return;

		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		const rotateXTo = gsap.quickTo(image, 'rotateX', { duration: 0.45, ease: 'power3.out' });
		const rotateYTo = gsap.quickTo(image, 'rotateY', { duration: 0.45, ease: 'power3.out' });
		const onPointerMove = (event: PointerEvent): void => {
			if (event.pointerType !== 'mouse' || reduceMotion.matches) return;
			const bounds = node.getBoundingClientRect();
			if (!bounds.width || !bounds.height) return;

			const x = (event.clientX - bounds.left) / bounds.width - 0.5;
			const y = (event.clientY - bounds.top) / bounds.height - 0.5;
			gsap.set(image, { transformPerspective: 1100 });
			rotateYTo(x * 5);
			rotateXTo(y * -5);
		};
		const resetTilt = (): void => {
			rotateXTo(0);
			rotateYTo(0);
		};

		node.addEventListener('pointermove', onPointerMove);
		node.addEventListener('pointerleave', resetTilt);

		return {
			destroy() {
				node.removeEventListener('pointermove', onPointerMove);
				node.removeEventListener('pointerleave', resetTilt);
				gsap.killTweensOf(image);
				image.style.removeProperty('transform');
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

	function registerFeaturedCard(node: HTMLAnchorElement, index: number) {
		featuredCardRefs[index] = node;
		return {
			destroy() {
				featuredCardRefs[index] = undefined;
			}
		};
	}

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);
		const media = window.matchMedia('(max-width: 811px)');
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		const main = document.querySelector<HTMLElement>('#main-content');
		let context: gsap.Context | undefined;
		let readyObserver: MutationObserver | undefined;
		let disposed = false;

		const setupProjectAnimations = (): void => {
			const scope = allProjects ? root : featuredGrid;
			if (!scope) return;
			context?.revert();
			context = undefined;
			if (!allProjects && reducedMotion.matches) return;
			context = gsap.context(() => {
				if (allProjects && root) {
					canvasRefs.slice(0, -1).forEach((canvas, index) => {
						if (!canvas) return;
						gsap.set(canvas, { yPercent: 0 });
						gsap
							.timeline({
								scrollTrigger: {
									id: `projectRef-${index}`,
									trigger: root,
									start: `top+=${window.innerHeight * index}`,
									end: () => `+=${(canvasRefs.length - 2) * window.innerHeight}`,
									scrub: true,
									scroller: main ?? undefined,
									invalidateOnRefresh: true
								}
							})
							.to(canvas, { yPercent: 100, stagger: 1 });
					});
					return;
				}

				featuredCardRefs.forEach((card, index) => {
					if (!card) return;
					const cardCenter = card.getBoundingClientRect().left + card.offsetWidth / 2;
					const side = cardCenter < window.innerWidth / 2 ? -1 : 1;
					const mobileSide = index % 2 === 0 ? -1 : 1;
					const direction = isMobile ? mobileSide : side;
					const entryAngle = isMobile ? 32 : 58;
					const exitAngle = isMobile ? -26 : -46;
					const sideShift = isMobile ? 7 : 18;

					gsap
						.timeline({
							scrollTrigger: {
								id: `featured-project-${index}`,
								trigger: card,
								start: 'top bottom+=10%',
								end: 'bottom top-=20%',
								scrub: true,
								scroller: main ?? undefined,
								invalidateOnRefresh: true
							}
						})
						.fromTo(
							card,
							{
								z: isMobile ? 120 : 260,
								rotateX: entryAngle,
								rotateZ: direction * (isMobile ? 2 : 5),
								xPercent: -direction * sideShift,
								skewX: -direction * (isMobile ? 3 : 9),
								yPercent: isMobile ? 18 : 70,
								filter: 'blur(5px) brightness(65%) contrast(145%)'
							},
							{
								z: 0,
								rotateX: 0,
								rotateZ: 0,
								xPercent: 0,
								skewX: 0,
								yPercent: 0,
								filter: 'blur(0px) brightness(100%) contrast(100%)',
								ease: 'sine',
								immediateRender: false
							},
							0
						)
						.to(
							card,
							{
								z: isMobile ? 100 : 210,
								rotateX: exitAngle,
								rotateZ: -direction,
								xPercent: -direction * (isMobile ? 4 : 9),
								skewX: direction * (isMobile ? 2 : 5),
								filter: 'blur(3px) brightness(72%) contrast(125%)',
								ease: 'sine.in'
							},
							0.58
						);
				});
			}, scope);
			ScrollTrigger.refresh();
		};

		const onResize = (): void => {
			isMobile = media.matches;
			void tick().then(() => {
				if (!disposed && main?.dataset.projectsReady === 'true') setupProjectAnimations();
			});
		};

		const onMotionPreferenceChange = (): void => {
			if (main?.dataset.projectsReady === 'true') setupProjectAnimations();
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
		reducedMotion.addEventListener('change', onMotionPreferenceChange);

		return () => {
			disposed = true;
			window.removeEventListener('resize', onResize);
			reducedMotion.removeEventListener('change', onMotionPreferenceChange);
			readyObserver?.disconnect();
			context?.revert();
		};
	});
</script>

{#if allProjects}
<section
	class="titleContainer allProjectsTitleContainer layout-block-inner"
>
	<h1 class="title allProjectsTitle" aria-label={titleText}>
		{titleText}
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
				aria-label={m.view_product({ product: project.title })}
				data-sveltekit-reset="false"
			>
				<div
					class="projectsWrap allProjectsWrap"
					style={`height: ${wrapHeight}svh; top: ${wrapTop}svh`}
				>
					<div class="container layout-grid-inner">
						<div class="projectsDetails">
							<h6>{productCategories[project.id]()}</h6>
							<h3>{project.title}</h3>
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

	</div>
</section>
{:else}
<section class="featured-heading layout-grid-inner">
	<h1 class="title" aria-label={titleText}>
		<span class="titleReveal" use:revealTitle aria-hidden="true">
			{#each titleCharacters as character, index}
				<span class="char" style={`--i: ${index}`}>{character}</span>
			{/each}
		</span>
	</h1>
	<p class="featured-intro">
		{m.featured_intro()}
	</p>
</section>

<section class="featured-work layout-block-inner">
	<div class="featured-grid" bind:this={featuredGrid}>
		{#each projects as project, index (project.id)}
			<a
				class="featured-card"
				href={`/projects/${project.id}`}
				aria-label={m.view_product({ product: project.title })}
				data-sveltekit-reset="false"
				use:productTilt
				use:registerFeaturedCard={index}
			>
				<div class="featured-image">
					<img src={project.image} alt={project.title} loading="lazy" />
					<span class="featured-arrow" aria-hidden="true">↗</span>
				</div>
				<div class="featured-meta">
					<p class="featured-category">{productCategories[project.id]()}</p>
					<h2 class="featured-name" aria-label={project.title}>
						<span class="titleReveal" use:revealTitle aria-hidden="true">
							{#each [...project.title] as character, index (`${project.id}-${index}`)}
								<span class="char" style={`--i: ${index}`}>
									{character === ' ' ? '\u00a0' : character}
								</span>
							{/each}
						</span>
					</h2>
				</div>
			</a>
		{/each}
	</div>

	<div class="buttonContainer">
		<a
			class="btnPosnawr"
			href="/projects"
			aria-label={m.all_projects()}
			data-sveltekit-reset="false"
			use:projectButton
		>
			<span class="labelClassic">{m.all_projects()}</span>
			<svg class="arrowClassic" viewBox="0 0 26 27" aria-hidden="true">
				<path
					d="M23.2338 12.28L14.7538 20.8V0.239998H11.3538V20.76L2.87375 12.28L0.59375 14.56L13.0738 27L25.5138 14.56L23.2338 12.28Z"
				/>
			</svg>
			<span class="ball" aria-hidden="true"></span>
		</a>
	</div>
</section>
{/if}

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

	.featured-heading {
		align-items: end;
		padding-top: calc(var(--portfolio-layout-columns-gap) * 3);
		padding-bottom: calc(var(--portfolio-layout-columns-gap) * 1.5);
		background: var(--portfolio-white);
	}

	.featured-heading .title {
		grid-column: 1 / 10;
		padding: 0;
		font-size: 7vw;
		font-weight: 450;
		letter-spacing: -0.07em;
		line-height: 0.95;
	}

	.featured-intro {
		grid-column: 11 / -1;
		max-width: 24rem;
		margin: 0 0 0.45vw auto;
		font-size: 0.92vw;
		font-weight: 550;
		line-height: 1.45;
		text-transform: uppercase;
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

	.featured-name .titleReveal {
		overflow: hidden;
		vertical-align: top;
	}

	.titleReveal:not(.reveal-ready) .char,
	/* svelte-ignore css_unused_selector */
	.titleReveal:global(.reveal-ready:not(.visible)) > .char {
		opacity: 0;
		transform: translateY(110%);
	}

	.char {
		display: inline-block;
		transition:
			opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1),
			transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
		transition-delay: calc(28ms * var(--i));
	}

	/* svelte-ignore css_unused_selector */
	.titleReveal:global(.visible) > .char {
		opacity: 1;
		transform: translateY(0);
	}

	.featured-work {
		padding-top: calc(var(--portfolio-layout-columns-gap) * 1.5);
		padding-bottom: calc(var(--portfolio-layout-columns-gap) * 4);
		background: var(--portfolio-white);
	}

	.featured-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: var(--portfolio-layout-columns-gap);
		row-gap: calc(var(--portfolio-layout-columns-gap) * 3);
		perspective: 1400px;
		perspective-origin: 50% 40%;
	}

	.featured-card {
		display: block;
		min-width: 0;
		color: var(--portfolio-ink);
		transform-style: preserve-3d;
	}

	.featured-image {
		position: relative;
		aspect-ratio: 1.54;
		overflow: hidden;
		border-radius: calc(var(--portfolio-layout-columns-gap) * 0.28);
		background: color-mix(in srgb, var(--portfolio-ink) 8%, var(--portfolio-white));
		transform-style: preserve-3d;
		will-change: transform;
	}

	.featured-image img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 0.9s cubic-bezier(0.2, 1, 0.3, 1);
	}

	.featured-card:hover .featured-image img,
	.featured-card:focus-visible .featured-image img {
		transform: scale(1.035);
	}

	.featured-arrow {
		position: absolute;
		inset-inline-end: calc(var(--portfolio-layout-columns-gap) * 0.8);
		bottom: calc(var(--portfolio-layout-columns-gap) * 0.8);
		display: grid;
		width: calc(var(--portfolio-layout-columns-gap) * 2.4);
		aspect-ratio: 1;
		place-items: center;
		border-radius: 50%;
		background: var(--portfolio-white);
		font-size: 1.25vw;
		opacity: 0;
		transform: translate(calc(var(--inline-direction) * -0.4vw), 0.4vw)
			scaleX(var(--inline-direction));
		transition:
			opacity 0.35s ease,
			transform 0.45s cubic-bezier(0.2, 1, 0.3, 1);
	}

	.featured-card:hover .featured-arrow,
	.featured-card:focus-visible .featured-arrow {
		opacity: 1;
		transform: scaleX(var(--inline-direction));
	}

	.featured-meta {
		padding-top: calc(var(--portfolio-layout-columns-gap) * 0.55);
	}

	.featured-category {
		margin: 0 0 calc(var(--portfolio-layout-columns-gap) * 0.35);
		font-size: 0.72vw;
		font-weight: 550;
		line-height: 1.4;
		text-transform: uppercase;
	}

	.featured-name {
		margin: 0;
		font-size: 3.4vw;
		font-weight: 450;
		letter-spacing: -0.055em;
		line-height: 1.05;
	}

	.featured-name .char {
		transition-duration: 0.75s;
		transition-delay: calc(34ms * var(--i));
	}

	@media (prefers-reduced-motion: reduce) {
		.char,
		.featured-image img,
		.featured-arrow {
			transition: none;
		}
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
		inset-inline: 0;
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
		inset-inline-end: calc(var(--portfolio-layout-columns-gap) * -0.8);
		width: 0.6vw;
		height: 0.6vw;
		fill: var(--portfolio-ink);
		stroke: var(--portfolio-ink);
		transform: scaleX(var(--inline-direction)) rotate(-90deg);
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
		transform: translate3d(calc(var(--inline-direction) * var(--portfolio-layout-columns-gap) * -0.4), 0, 0);
	}

	.btnPosnawr:hover .arrowClassic {
		transform: translate3d(calc(var(--inline-direction) * var(--portfolio-layout-columns-gap) * -1.3), 0, 0)
			scaleX(var(--inline-direction)) rotate(-90deg);
	}

	@media (max-width: 811px) {
		.title {
			grid-column: 1 / 7;
			font-size: 9.4vw;
			line-height: 130%;
		}

		.featured-heading {
			padding-top: calc(var(--portfolio-layout-columns-gap) * 2.5);
			padding-bottom: var(--portfolio-layout-columns-gap);
		}

		.featured-heading .title {
			grid-column: 1 / -1;
			font-size: 11vw;
			line-height: 1;
		}

		.featured-intro {
			grid-column: 1 / -1;
			max-width: 70%;
			margin: 0;
			font-size: 2.8vw;
		}

		.featured-work {
			padding-top: var(--portfolio-layout-columns-gap);
			padding-bottom: calc(var(--portfolio-layout-columns-gap) * 3);
		}

		.featured-grid {
			grid-template-columns: minmax(0, 1fr);
			row-gap: calc(var(--portfolio-layout-columns-gap) * 1.5);
		}

		.featured-image {
			aspect-ratio: 1.35;
			border-radius: calc(var(--portfolio-layout-columns-gap) * 0.5);
			transform: none !important;
		}

		.featured-arrow {
			inset-inline-end: var(--portfolio-layout-columns-gap);
			bottom: var(--portfolio-layout-columns-gap);
			width: calc(var(--portfolio-layout-columns-gap) * 2.5);
			font-size: 4vw;
			opacity: 1;
			transform: none;
		}

		.featured-meta {
			padding-top: calc(var(--portfolio-layout-columns-gap) * 0.6);
		}

		.featured-category {
			margin-bottom: calc(var(--portfolio-layout-columns-gap) * 0.25);
			font-size: 2.7vw;
		}

		.featured-name {
			font-size: 8vw;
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
			inset-inline-start: 50%;
			width: 83%;
			transform: translate(calc(var(--inline-direction) * -50%), -50%);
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
