<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import { featuredProducts } from '@mulverse/content/products';
	import type { ProductContent } from '@mulverse/content/products';
	import ClientBadge from './client-badge.svelte';

	const titleCharacters = [...'Products'];
	const [firstProduct, secondProduct, thirdProduct] = featuredProducts;

	let section: HTMLElement;
	let isMobile = $state(false);
	let textRefs: (HTMLDivElement | undefined)[] = [];

	function bindText(node: HTMLDivElement, index: number) {
		textRefs[index] = node;
		return {
			destroy() {
				textRefs[index] = undefined;
			}
		};
	}

	function revealClient(node: HTMLElement) {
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

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);
		const media = window.matchMedia('(max-width: 811px)');
		let context: gsap.Context | undefined;

		const setupScrollAnimation = (): void => {
			context?.revert();
			if (isMobile) return;

			context = gsap.context(() => {
				textRefs.forEach((text, index) => {
					if (!text) return;

					const viewportOffset = (percentage: number): number =>
						(window.innerHeight * percentage) / 100;
					gsap
						.timeline({
							scrollTrigger: {
								trigger: section,
								start:
									index === 0
										? `top-=${viewportOffset(35)}`
										: `top+=${viewportOffset(35 + 5.5555556 * index)}`,
								end:
									index === 0
										? `bottom-=${viewportOffset(35 + 5.5555556 * index)}`
										: `bottom+=${viewportOffset(25)}`,
								toggleActions: 'play none reverse none',
								scrub: true,
								scroller: document.getElementById('main-content') ?? undefined,
								invalidateOnRefresh: true
							}
						})
						.to(text, { top: `${10 + 30 * index + 5.5555556 * index}vw` });
				});
			}, section);
		};

		isMobile = media.matches;
		setupScrollAnimation();

		const onResize = (): void => {
			const nextIsMobile = media.matches;
			if (nextIsMobile !== isMobile) {
				isMobile = nextIsMobile;
				void tick().then(setupScrollAnimation);
				return;
			}
			setupScrollAnimation();
		};

		window.addEventListener('resize', onResize);
		return () => {
			window.removeEventListener('resize', onResize);
			context?.revert();
		};
	});
</script>

{#snippet productDescription(product: ProductContent)}
	<div class="description-reveal reveal-group" use:revealClient>
		<div class="line-mask">
			<div class="reveal-line">{product.summary}</div>
		</div>
	</div>
{/snippet}

<section class="clients-section layout-grid-inner" bind:this={section}>
	<h1 class="section-title">
		<span class="title-characters reveal-group" use:revealClient>
			{#each titleCharacters as character, index}
				<span class="title-character" style={`--line-index: ${index}`}>
					<span>{character}</span>
				</span>
			{/each}
		</span>
	</h1>

	{#if isMobile}
		<div class="mobile-empty"></div>
		<div class="mobile-count">
			<div class="reveal-group" use:revealClient>
				<h6 class="reveal-line">{firstProduct.category}</h6>
			</div>
		</div>
	{/if}

	<div class="badge-first">
		<ClientBadge company={1} product={firstProduct} />
	</div>

	{#if isMobile}
		<div class="mobile-empty-second"></div>
		<div class="mobile-text">
			<div class="reveal-group" use:revealClient>
				<h4 class="client-name reveal-line">{firstProduct.title}</h4>
			</div>
			{@render productDescription(firstProduct)}
		</div>
	{:else}
		<div class="empty-first"></div>
		<div class="first-text" use:bindText={0}>
			<div class="reveal-group" use:revealClient>
				<h6 class="reveal-line">{firstProduct.category}</h6>
			</div>
			<div class="reveal-group" use:revealClient>
				<h4 class="client-name reveal-line">{firstProduct.title}</h4>
			</div>
			{@render productDescription(firstProduct)}
		</div>
	{/if}

	{#if isMobile}
		<div class="mobile-empty"></div>
		<div class="mobile-count">
			<div class="reveal-group" use:revealClient>
				<h6 class="reveal-line">{secondProduct.category}</h6>
			</div>
		</div>
	{:else}
		<div class="empty-second"></div>
	{/if}

	<div class="badge-second">
		<ClientBadge company={2} product={secondProduct} />
	</div>

	{#if isMobile}
		<div class="mobile-empty-second"></div>
		<div class="mobile-text">
			<div class="reveal-group" use:revealClient>
				<h4 class="client-name reveal-line">{secondProduct.title}</h4>
			</div>
			{@render productDescription(secondProduct)}
		</div>
	{:else}
		<div class="second-text" use:bindText={1}>
			<div class="reveal-group" use:revealClient>
				<h6 class="reveal-line">{secondProduct.category}</h6>
			</div>
			<div class="reveal-group" use:revealClient>
				<h4 class="client-name reveal-line">{secondProduct.title}</h4>
			</div>
			{@render productDescription(secondProduct)}
		</div>
		<div class="empty-fourth"></div>
	{/if}

	{#if isMobile}
		<div class="mobile-empty"></div>
		<div class="mobile-count">
			<div class="reveal-group" use:revealClient>
				<h6 class="reveal-line">{thirdProduct.category}</h6>
			</div>
		</div>
	{/if}

	<div class="badge-third">
		<ClientBadge company={3} product={thirdProduct} />
	</div>

	{#if isMobile}
		<div class="mobile-empty-second"></div>
		<div class="mobile-text">
			<div class="reveal-group" use:revealClient>
				<h4 class="client-name reveal-line">{thirdProduct.title}</h4>
			</div>
			{@render productDescription(thirdProduct)}
		</div>
	{:else}
		<div class="empty-fifth"></div>
		<div class="third-text" use:bindText={2}>
			<div class="reveal-group" use:revealClient>
				<h6 class="reveal-line">{thirdProduct.category}</h6>
			</div>
			<div class="reveal-group" use:revealClient>
				<h4 class="client-name reveal-line">{thirdProduct.title}</h4>
			</div>
			{@render productDescription(thirdProduct)}
		</div>
	{/if}
</section>

<style>
	.clients-section {
		position: relative;
		grid-template-columns: repeat(var(--portfolio-layout-columns-count), minmax(0, 1fr));
		row-gap: 0;
	}

	.section-title {
		grid-column: 1 / -1;
		margin: 0;
		background: var(--portfolio-white);
		padding-bottom: var(--portfolio-layout-columns-gap);
		font-size: 6.7vw;
		font-weight: 550;
		line-height: 1.2;
	}

	.title-characters {
		display: inline-block;
	}

	.title-character {
		display: inline-block;
		overflow: hidden;
	}

	.title-character > span {
		display: inline-block;
		opacity: 0;
		transform: translateY(20%);
	}

	.title-characters:global(.visible) > .title-character > span {
		transition: 0.45s ease-in-out all;
		transition-delay: calc(50ms * var(--line-index));
		opacity: 1;
		transform: translateY(0);
	}

	.badge-first,
	.badge-second,
	.badge-third {
		position: relative;
		height: 30vw;
		border-radius: var(--portfolio-layout-columns-gap);
		box-shadow: 0 0 0 var(--portfolio-layout-columns-gap) var(--portfolio-white);
	}

	.badge-first {
		grid-column: 1 / 6;
	}

	.empty-first {
		position: relative;
		grid-column: 6 / 17;
		background: var(--portfolio-white);
		box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.15) var(--portfolio-white);
	}

	.empty-first::before {
		position: absolute;
		z-index: 1;
		left: calc(var(--portfolio-layout-columns-gap) * -1);
		width: var(--portfolio-layout-columns-gap);
		height: 100%;
		background: var(--portfolio-white);
		content: '';
	}

	.first-text,
	.second-text,
	.third-text {
		position: absolute;
		z-index: 2;
		display: flex;
		flex-direction: column;
		gap: var(--portfolio-layout-columns-gap);
		background: var(--portfolio-white);
	}

	.first-text {
		top: 25vw;
		grid-column: 7 / 12;
	}

	.empty-second {
		position: relative;
		grid-column: 1 / 12;
		background: var(--portfolio-white);
		box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.15) var(--portfolio-white);
	}

	.empty-second::after,
	.empty-fourth::after {
		position: absolute;
		right: calc(var(--portfolio-layout-columns-gap) * -1);
		width: var(--portfolio-layout-columns-gap);
		height: 100%;
		background: var(--portfolio-white);
		content: '';
	}

	.badge-second {
		grid-column: 12 / 17;
		margin-top: calc(var(--portfolio-layout-columns-gap) * 4);
	}

	.badge-second::before,
	.badge-third::before {
		position: absolute;
		z-index: 1;
		top: calc(var(--portfolio-layout-columns-gap) * -4);
		width: 100%;
		height: calc(var(--portfolio-layout-columns-gap) * 4);
		background: var(--portfolio-white);
		box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.15) var(--portfolio-white);
		content: '';
	}

	.second-text {
		top: 55vw;
		grid-column: 1 / 6;
	}

	.empty-fourth {
		position: relative;
		grid-column: 1 / 6;
		background: var(--portfolio-white);
		box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.15) var(--portfolio-white);
	}

	.badge-third {
		grid-column: 6 / 11;
		margin-top: calc(var(--portfolio-layout-columns-gap) * 4);
	}

	.empty-fifth {
		position: relative;
		grid-column: 11 / 17;
		background: var(--portfolio-white);
		box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.15) var(--portfolio-white);
	}

	.empty-fourth::after {
		right: calc(var(--portfolio-layout-columns-gap) * -1);
	}

	.empty-fifth::after {
		position: absolute;
		left: calc(var(--portfolio-layout-columns-gap) * -1);
		width: var(--portfolio-layout-columns-gap);
		height: 100%;
		background: var(--portfolio-white);
		content: '';
	}

	.third-text {
		top: 92vw;
		grid-column: 12 / 17;
	}

	.client-name {
		margin: 0;
		font-size: 2.3vw;
		font-weight: 750;
		line-height: 1.3;
	}

	.first-text h6,
	.second-text h6,
	.third-text h6 {
		margin: 0;
		font-size: 1.5vw;
		font-weight: 550;
		line-height: 1.4;
	}

	.reveal-group {
		overflow: hidden;
	}

	.line-mask {
		overflow: hidden;
	}

	.reveal-line {
		display: block;
		margin: 0;
		opacity: 0;
		transform: translateY(100%) skewY(1deg);
	}

	.reveal-group:global(.visible) > .reveal-line,
	.reveal-group:global(.visible) > .line-mask > .reveal-line {
		transition:
			transform 0.45s ease-out,
			opacity 0.45s ease-out;
		transition-delay: calc(50ms * var(--line-index, 0));
		opacity: 1;
		transform: translateY(0) skewY(0);
	}

	.first-text .reveal-line,
	.second-text .reveal-line,
	.third-text .reveal-line {
		background: var(--portfolio-white);
	}

	.description-reveal {
		font-size: 1.15vw;
		font-weight: 550;
		line-height: 1.4;
	}

	@media (max-width: 811px) {
		.section-title {
			grid-column: 1 / 7;
			font-size: 9.4vw;
			line-height: 1.3;
		}

		.mobile-empty {
			position: relative;
			grid-column: 1 / 7;
			height: calc(var(--portfolio-layout-columns-gap) * 2);
			background: var(--portfolio-white);
		}

		.mobile-count {
			position: relative;
			background: var(--portfolio-white);
			box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.5) var(--portfolio-white);
		}

		.mobile-count::after {
			position: absolute;
			z-index: 1;
			top: 0;
			right: calc(var(--portfolio-layout-columns-gap) * -1);
			width: var(--portfolio-layout-columns-gap);
			height: 100%;
			background: var(--portfolio-white);
			content: '';
		}

		.badge-first,
		.badge-second,
		.badge-third {
			grid-column: 2 / 7;
			height: 90vw;
			margin-top: 0;
			border-radius: calc(var(--portfolio-layout-columns-gap) * 0.5);
			box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.5) var(--portfolio-white);
		}

		.badge-second::before,
		.badge-third::before {
			content: none;
		}

		.empty-first,
		.empty-second,
		.empty-fourth,
		.empty-fifth,
		.first-text,
		.second-text,
		.third-text {
			display: none;
		}

		.mobile-empty-second {
			position: relative;
			grid-column: 1 / 7;
			background: var(--portfolio-white);
			box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.5) var(--portfolio-white);
		}

		.mobile-empty-second::after {
			position: absolute;
			z-index: 1;
			right: calc(var(--portfolio-layout-columns-gap) * -1);
			width: var(--portfolio-layout-columns-gap);
			height: 100%;
			background: var(--portfolio-white);
			content: '';
		}

		.mobile-text {
			grid-column: 2 / 7;
			display: flex;
			flex-direction: column;
			gap: var(--portfolio-layout-columns-gap);
			background: var(--portfolio-white);
			padding: calc(var(--portfolio-layout-columns-gap) * 2) 0;
			box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.07) var(--portfolio-white);
		}

		.client-name {
			font-size: 5.9vw;
			line-height: 1.4;
		}

		.mobile-count h6 {
			margin: 0;
			font-size: 3.4vw;
			font-weight: 550;
			line-height: 1.4;
		}

		.description-reveal {
			font-size: 3.1vw;
			line-height: 1.4;
		}
	}
</style>
