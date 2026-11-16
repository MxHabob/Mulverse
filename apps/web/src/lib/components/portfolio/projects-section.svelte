<script lang="ts">
	import { gsap } from 'gsap';
	import { featuredProducts, products, type ProductId } from '@mulverse/content/products';
	import { Link, prefersReducedMotion } from '@mulverse/ui';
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
	let titleText = $derived(allProjects ? m.projects_heading() : m.featured_work());
	let titleIsArabic = $derived(/[\u0600-\u06ff]/u.test(titleText));
	let projectCount = $derived(
		new Intl.NumberFormat(titleIsArabic ? 'ar' : 'en', { minimumIntegerDigits: 2 }).format(
			projects.length
		)
	);
	let titleCharacters = $derived(
		[...titleText].map((character) => (character === ' ' ? '\u00a0' : character))
	);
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

	function productTilt(node: HTMLElement) {
		if (prefersReducedMotion()) return;

		const image = node.matches('.featured-image')
			? node
			: node.querySelector<HTMLElement>('.featured-image');
		if (!image) return;

		const rotateXTo = gsap.quickTo(image, 'rotationX', { duration: 0.45, ease: 'power3.out' });
		const rotateYTo = gsap.quickTo(image, 'rotationY', { duration: 0.45, ease: 'power3.out' });
		const onPointerMove = (event: PointerEvent): void => {
			if (event.pointerType !== 'mouse') return;
			const bounds = image.getBoundingClientRect();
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

		image.addEventListener('pointermove', onPointerMove);
		image.addEventListener('pointerleave', resetTilt);

		return {
			destroy() {
				image.removeEventListener('pointermove', onPointerMove);
				image.removeEventListener('pointerleave', resetTilt);
				gsap.killTweensOf(image);
				image.style.removeProperty('transform');
			}
		};
	}

	function projectButton(node: HTMLElement) {
		if (prefersReducedMotion()) return;

		const link = node.closest<HTMLAnchorElement>('a');
		const ball = link?.querySelector<HTMLElement>('.ball');
		if (!link || !ball) return;

		let relX = 0;
		let relY = 0;

		const onMouseEnter = (event: MouseEvent): void => {
			const bounds = link.getBoundingClientRect();
			if (!bounds.width) return;

			relY = event.clientY < bounds.top + bounds.height / 2 ? 0 : 100;
			relX = ((event.clientX - bounds.left) / bounds.width) * 100;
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

		link.addEventListener('mouseenter', onMouseEnter);
		link.addEventListener('mouseleave', onMouseLeave);

		return {
			destroy() {
				link.removeEventListener('mouseenter', onMouseEnter);
				link.removeEventListener('mouseleave', onMouseLeave);
				gsap.killTweensOf(ball);
			}
		};
	}

</script>

{#if allProjects}
<section
	class="titleContainer allProjectsTitleContainer layout-block-inner"
>
	<div class="all-projects-heading">
		<h1 class="title allProjectsTitle" aria-label={titleText}>
			{titleText}
		</h1>
		<div class="all-projects-index" role="img" aria-label={m.projects_count({ count: projects.length })}>
			<span class="all-projects-count" aria-hidden="true">{projectCount}</span>
			<svg class="all-projects-scroll-mark" viewBox="0 0 32 32" aria-hidden="true">
				<path d="M4 4 28 28M28 28V8M28 28H8" />
			</svg>
		</div>
	</div>
</section>

<section class="all-projects-section layout-block-inner">
	<div class="all-projects-grid">
		{#each projects as project, index (project.id)}
			<Link
				class="featured-card all-project-card"
				variant="secondary"
				href={`/p/${project.id}`}
				id={project.id}
				aria-label={m.view_product({ product: project.title })}
				data-sveltekit-reset={false}
			>
				<div class="featured-image" use:productTilt>
					<img src={project.image} alt={project.title} loading={index < 2 ? 'eager' : 'lazy'} />
				</div>
				<div class="featured-meta">
					<p class="featured-category">{productCategories[project.id]()}</p>
					<h2 class="featured-name" aria-label={project.title}>
						<svg class="featured-arrow" viewBox="0 0 32 32" aria-hidden="true">
							<path d="M4 16h23M17 5l11 11-11 11" />
						</svg>
						<span class="titleReveal" use:revealTitle aria-hidden="true">
							{#each [...project.title] as character, characterIndex (`all-${project.id}-${characterIndex}`)}
								<span class="char" style={`--i: ${characterIndex}`}>
									{character === ' ' ? '\u00a0' : character}
								</span>
							{/each}
						</span>
					</h2>
				</div>
			</Link>
		{/each}
	</div>
</section>
{:else}
<section class="featured-heading layout-grid-inner">
	<h1 class="title" class:arabicTitle={titleIsArabic} aria-label={titleText}>
		{#if titleIsArabic}
			<span class="titleReveal arabicTitleReveal" use:revealTitle aria-hidden="true">{titleText}</span>
		{:else}
			<span class="titleReveal" use:revealTitle aria-hidden="true">
				{#each titleCharacters as character, index}
					<span class="char" style={`--i: ${index}`}>{character}</span>
				{/each}
			</span>
		{/if}
	</h1>
	<p class="featured-intro">
		{m.featured_intro()}
	</p>
</section>

<section class="featured-work layout-block-inner">
	<div class="featured-grid">
		{#each projects as project, index (project.id)}
			<Link
				class="featured-card"
				variant="secondary"
				href={`/p/${project.id}`}
				aria-label={m.view_product({ product: project.title })}
				data-sveltekit-reset={false}
			>
				<div class="featured-image" use:productTilt>
					<img src={project.image} alt={project.title} loading="lazy" />
				</div>
				<div class="featured-meta">
					<p class="featured-category">{productCategories[project.id]()}</p>
					<h2 class="featured-name" aria-label={project.title}>
						<svg class="featured-arrow" viewBox="0 0 32 32" aria-hidden="true">
							<path d="M4 16h23M17 5l11 11-11 11" />
						</svg>
						<span class="titleReveal" use:revealTitle aria-hidden="true">
							{#each [...project.title] as character, index (`${project.id}-${index}`)}
								<span class="char" style={`--i: ${index}`}>
									{character === ' ' ? '\u00a0' : character}
								</span>
							{/each}
						</span>
					</h2>
				</div>
			</Link>
		{/each}
	</div>

	<div class="buttonContainer">
		<Link
			class="btnPosnawr"
			variant="secondary"
			href="/p"
			aria-label={m.all_projects()}
			data-sveltekit-reset={false}
		>
			<span class="project-button-behavior" use:projectButton aria-hidden="true"></span>
			<span class="labelClassic">{m.all_projects()}</span>
			<svg class="arrowClassic" viewBox="0 0 26 27" aria-hidden="true">
				<path
					d="M23.2338 12.28L14.7538 20.8V0.239998H11.3538V20.76L2.87375 12.28L0.59375 14.56L13.0738 27L25.5138 14.56L23.2338 12.28Z"
				/>
			</svg>
			<span class="ball" aria-hidden="true"></span>
		</Link>
	</div>
</section>
{/if}

<style>
	.titleContainer {
		align-items: center;
		background-color: var(--portfolio-surface);
		padding-top: 0;
		padding-bottom: 0;
	}

	.titleContainer.allProjectsTitleContainer {
		position: relative;
		display: block;
		width: 100%;
		padding-top: calc(
			var(--portfolio-layout-padding-block) + var(--portfolio-nav-height) +
				var(--portfolio-layout-columns-gap)
		);
		padding-bottom: calc(var(--portfolio-layout-columns-gap) * 2);
	}

	.all-projects-heading {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--portfolio-layout-columns-gap);
	}

	.title {
		grid-column: 1 / 10;
		margin: 0;
		padding-bottom: var(--portfolio-layout-columns-gap);
		font-size: var(--portfolio-type-display);
		font-weight: var(--portfolio-weight-medium);
		letter-spacing: var(--portfolio-tracking-display);
		line-height: var(--portfolio-leading-display);
	}

	.featured-heading {
		align-items: end;
		padding-top: calc(var(--portfolio-layout-columns-gap) * 3);
		padding-bottom: calc(var(--portfolio-layout-columns-gap) * 1.5);
		background: var(--portfolio-surface);
	}

	.featured-heading .title {
		grid-column: 1 / 10;
		padding: 0;
		font-size: var(--portfolio-type-display);
		font-weight: var(--portfolio-weight-regular);
		letter-spacing: var(--portfolio-tracking-display);
		line-height: 0.98;
	}

	.featured-heading .title.arabicTitle {
		letter-spacing: normal;
	}

	.featured-intro {
		grid-column: 11 / -1;
		max-width: 24rem;
		margin: 0 0 0.45vw auto;
		font-size: var(--portfolio-type-label);
		font-weight: var(--portfolio-weight-medium);
		letter-spacing: var(--portfolio-tracking-label);
		line-height: var(--portfolio-leading-copy);
		text-transform: uppercase;
	}

	.title.allProjectsTitle {
		position: relative;
		grid-column: auto;
		width: auto;
		font-size: clamp(7.5rem, 17vw, var(--portfolio-type-decorative));
		font-weight: var(--portfolio-weight-regular);
		line-height: 0.82;
		white-space: nowrap;
		padding-bottom: 0;
	}

	.all-projects-index {
		display: flex;
		flex: 0 0 auto;
		flex-direction: column;
		align-items: center;
		gap: calc(var(--portfolio-layout-columns-gap) * 2);
	}

	.all-projects-count {
		font-size: clamp(2rem, 4vw, 4.5rem);
		font-weight: var(--portfolio-weight-regular);
		line-height: 1;
	}

	.all-projects-scroll-mark {
		width: clamp(2.75rem, 4vw, 4.5rem);
		aspect-ratio: 1;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.2;
		transform: scaleX(var(--inline-direction));
	}

	.titleReveal {
		display: inline-block;
	}

	.arabicTitleReveal {
		opacity: 0;
		transform: translateY(110%);
		transition:
			opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1),
			transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.arabicTitleReveal:global(.visible) {
		opacity: 1;
		transform: translateY(0);
	}

	.featured-name .titleReveal {
		overflow: hidden;
		vertical-align: top;
		direction: ltr;
		unicode-bidi: isolate;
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
		background: var(--portfolio-surface);
	}

	.featured-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: calc(var(--portfolio-layout-columns-gap) * 1.5);
		row-gap: calc(var(--portfolio-layout-columns-gap) * 4);
		perspective: 1400px;
		perspective-origin: 50% 40%;
	}

	:global(.featured-card) {
		display: block;
		min-width: 0;
		color: var(--portfolio-ink);
		font: inherit;
		text-decoration: none;
		transform-style: preserve-3d;
	}

	:global(.featured-card:hover) {
		text-decoration: none;
	}

	.featured-image {
		position: relative;
		aspect-ratio: 1.54;
		overflow: hidden;
		border-radius: calc(var(--portfolio-layout-columns-gap) * 0.28);
		background: color-mix(in srgb, var(--portfolio-ink) 8%, var(--portfolio-surface));
		transform-style: preserve-3d;
		will-change: transform;
	}

	.featured-image img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.featured-arrow {
		width: 0;
		min-width: 0;
		height: 0.82em;
		flex: 0 0 auto;
		overflow: visible;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.5;
		opacity: 0;
		transform: translateX(calc(var(--inline-direction) * -0.2em)) scaleX(var(--inline-direction));
		transition:
			width 0.4s cubic-bezier(0.2, 1, 0.3, 1),
			margin-inline-end 0.4s cubic-bezier(0.2, 1, 0.3, 1),
			opacity 0.35s ease,
			transform 0.45s cubic-bezier(0.2, 1, 0.3, 1);
	}

	:global(.featured-card:hover) .featured-arrow,
	:global(.featured-card:focus-visible) .featured-arrow {
		width: 0.82em;
		margin-inline-end: 0.16em;
		opacity: 1;
		transform: translateX(0) scaleX(var(--inline-direction));
	}

	.featured-meta {
		padding-top: calc(var(--portfolio-layout-columns-gap) * 0.55);
	}

	.featured-category {
		margin: 0 0 calc(var(--portfolio-layout-columns-gap) * 0.35);
		font-size: var(--portfolio-type-meta);
		font-weight: var(--portfolio-weight-medium);
		letter-spacing: var(--portfolio-tracking-label);
		line-height: var(--portfolio-leading-copy);
		text-transform: uppercase;
	}

	.featured-name {
		display: flex;
		align-items: center;
		margin: 0;
		font-size: var(--portfolio-type-card);
		font-weight: var(--portfolio-weight-regular);
		letter-spacing: var(--portfolio-tracking-heading);
		line-height: var(--portfolio-leading-display);
	}

	.featured-name .char {
		transition-duration: 0.75s;
		transition-delay: calc(34ms * var(--i));
	}

	.all-projects-section {
		padding-top: calc(var(--portfolio-layout-columns-gap) * 2.5);
		padding-bottom: calc(var(--portfolio-layout-columns-gap) * 4);
		background: var(--portfolio-surface);
	}

	.all-projects-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: calc(var(--portfolio-layout-columns-gap) * 1.5);
		row-gap: calc(var(--portfolio-layout-columns-gap) * 4);
		perspective: 1400px;
		perspective-origin: 50% 40%;
	}

	:global(.all-project-card .featured-image) {
		border-radius: calc(var(--portfolio-layout-columns-gap) * 0.7);
		background: #101115;
	}

	.buttonContainer {
		display: flex;
		width: 100%;
		justify-content: center;
		padding: calc(var(--portfolio-layout-columns-gap) * 4) 0
			var(--portfolio-layout-columns-gap);
		background-color: var(--portfolio-surface);
		box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.07) var(--portfolio-surface);
	}

	:global(.btnPosnawr) {
		position: relative;
		display: flex;
		height: 2.5vw;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		gap: calc(var(--portfolio-layout-columns-gap) / 2);
		border-radius: 9vw;
		background-color: var(--card);
		padding: 0 1.25vw;
		color: var(--portfolio-button-foreground);
		text-decoration: none;
		isolation: isolate;
		box-shadow:
			0 0.32vw 0.52vw rgb(0 0 0 / 4%),
			0 0.12vw 0.22vw rgb(0 0 0 / 4%);
	}

	:global(.btnPosnawr .project-button-behavior) {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	:global(.btnPosnawr:hover) {
		text-decoration: none;
	}

	.labelClassic {
		z-index: 2;
		font-size: var(--portfolio-type-label);
		font-weight: var(--portfolio-weight-medium);
		line-height: 1;
		transition: all 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	.arrowClassic {
		position: absolute;
		z-index: 2;
		inset-inline-end: calc(var(--portfolio-layout-columns-gap) * -0.8);
		width: 0.6vw;
		height: 0.6vw;
		fill: var(--portfolio-button-foreground);
		stroke: var(--portfolio-button-foreground);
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
		background-color: var(--accent);
		transform: translate(-50%, -50%);
		transition:
			width 0.6s cubic-bezier(0.4, 0, 0.1, 1),
			height 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	:global(.btnPosnawr:hover .ball) {
		z-index: 1;
		width: 25vw;
		height: 25vw;
	}

	:global(.btnPosnawr:hover .labelClassic) {
		transform: translate3d(calc(var(--inline-direction) * var(--portfolio-layout-columns-gap) * -0.4), 0, 0);
	}

	:global(.btnPosnawr:hover .arrowClassic) {
		transform: translate3d(calc(var(--inline-direction) * var(--portfolio-layout-columns-gap) * -1.3), 0, 0)
			scaleX(var(--inline-direction)) rotate(-90deg);
	}

	@media (max-width: 811px) {
		.title {
			grid-column: 1 / 7;
			font-size: var(--portfolio-type-display);
			line-height: var(--portfolio-leading-display);
		}

		.featured-heading {
			padding-top: calc(var(--portfolio-layout-columns-gap) * 2.5);
			padding-bottom: var(--portfolio-layout-columns-gap);
		}

		.featured-heading .title {
			grid-column: 1 / -1;
			font-size: var(--portfolio-type-display);
			line-height: var(--portfolio-leading-display);
		}

		.featured-intro {
			grid-column: 1 / -1;
			max-width: 70%;
			margin: 0;
			font-size: var(--portfolio-type-label);
		}

		.featured-work {
			padding-top: var(--portfolio-layout-columns-gap);
			padding-bottom: calc(var(--portfolio-layout-columns-gap) * 3);
		}

		.featured-grid,
		.all-projects-grid {
			grid-template-columns: minmax(0, 1fr);
			row-gap: calc(var(--portfolio-layout-columns-gap) * 1.5);
		}

		.all-projects-grid {
			row-gap: calc(var(--portfolio-layout-columns-gap) * 2.5);
		}

		.featured-grid {
			row-gap: calc(var(--portfolio-layout-columns-gap) * 2.5);
		}

		.featured-image {
			aspect-ratio: 1.35;
			border-radius: calc(var(--portfolio-layout-columns-gap) * 0.5);
			transform: none !important;
		}

		.featured-arrow {
			width: 0.82em;
			margin-inline-end: 0.16em;
			opacity: 1;
			transform: scaleX(var(--inline-direction));
		}

		.featured-meta {
			padding-top: calc(var(--portfolio-layout-columns-gap) * 0.6);
		}

		.featured-category {
			margin-bottom: calc(var(--portfolio-layout-columns-gap) * 0.25);
			font-size: var(--portfolio-type-meta);
		}

		.featured-name {
			font-size: var(--portfolio-type-card);
		}

		.all-projects-section {
			padding-top: var(--portfolio-layout-columns-gap);
			padding-bottom: calc(var(--portfolio-layout-columns-gap) * 3);
		}

		.title.allProjectsTitle {
			font-size: var(--portfolio-type-display);
			line-height: var(--portfolio-leading-display);
		}

		.all-projects-index {
			gap: calc(var(--portfolio-layout-columns-gap) * 0.6);
		}

		.all-projects-count {
			font-size: clamp(1.5rem, 7vw, 2.5rem);
		}

		.all-projects-scroll-mark {
			width: clamp(2rem, 9vw, 3rem);
		}

		:global(.all-project-card .featured-image) {
			aspect-ratio: 1.35;
			border-radius: calc(var(--portfolio-layout-columns-gap) * 0.5);
		}

		:global(.btnPosnawr) {
			height: 9vw;
			padding: 0 4vw;
		}

		.labelClassic {
			font-size: var(--portfolio-type-label);
			line-height: 100%;
		}

		.arrowClassic {
			width: 2vw;
			height: 2vw;
		}

		:global(.btnPosnawr:hover .ball) {
			width: 80vw;
			height: 80vw;
		}

		:global(.btnPosnawr:hover .labelClassic) {
			transform: translate3d(calc(var(--portfolio-layout-columns-gap) * -0.3), 0, 0);
		}

		:global(.btnPosnawr:hover .arrowClassic) {
			transform: translate3d(calc(var(--portfolio-layout-columns-gap) * -1.2), 0, 0)
				rotate(-90deg);
		}
	}
</style>
