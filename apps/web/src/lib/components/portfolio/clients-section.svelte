<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import ClientBadge from './client-badge.svelte';
	import { reveal, revealWords } from './motion.js';

	let section: HTMLElement;
	let textRefs = $state<HTMLDivElement[]>([]);

	const clients = [
		{ name: 'Company 1', year: '2024', badge: 1 },
		{ name: 'Company 2', year: '2023', badge: 2 },
		{ name: 'Company 3', year: '2021', badge: 3 }
	] as const;

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);
		const mobile = window.matchMedia('(max-width: 811px)');
		let context: gsap.Context | undefined;
		const setup = (): void => {
			context?.revert();
			if (mobile.matches) return;
			context = gsap.context(() => {
				textRefs.forEach((text, index) => {
					gsap.fromTo(
						text,
						{ y: 0 },
						{
							y: `${30 + index * 5.555}vw`,
							ease: 'none',
							scrollTrigger: {
								trigger: section,
								scroller: document.getElementById('main-content') ?? undefined,
								start: `top+=${window.innerHeight * (index ? 0.35 + index * 0.0555 : -0.35)}`,
								end: `bottom+=${window.innerHeight * 0.25}`,
								scrub: true,
								invalidateOnRefresh: true
							}
						}
					);
				});
			}, section);
		};

		setup();
		mobile.addEventListener('change', setup);
		return () => {
			mobile.removeEventListener('change', setup);
			context?.revert();
		};
	});
</script>

<section class="clients-section" bind:this={section}>
	<div class="section-title page-grid">
		<p class="eyebrow">CLIENTS / EXPERIENCE</p>
		<h2 use:revealWords>
			<span data-word>Clients</span>
		</h2>
	</div>

	<div class="client-list">
		{#each clients as client, index (client.name)}
			<article class:reverse={index === 1} class="client-row">
				<div class="client-card" style={`--card-rotation: ${index % 2 === 0 ? '-5deg' : '5deg'}`}>
					<ClientBadge company={client.badge} label={client.name} />
				</div>
				<div class="client-copy" bind:this={textRefs[index]}>
					<p class="client-year" use:reveal>{client.year}</p>
					<h3 use:reveal>{client.name}</h3>
					<p use:reveal>
						Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor
						incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud
						exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
					</p>
				</div>
			</article>
		{/each}
	</div>
</section>

<style>
	.clients-section {
		position: relative;
		padding: calc(var(--portfolio-layout-columns-gap) * 2) var(--portfolio-layout-margin);
	}

	.eyebrow,
	.client-year {
		font-size: 0.68rem;
		letter-spacing: 0.12em;
	}

	.section-title {
		align-items: end;
		margin-bottom: clamp(3rem, 7vw, 7rem);
	}

	.section-title .eyebrow {
		grid-column: 1 / 5;
	}

	.section-title h2 {
		grid-column: 6 / 17;
		margin: 0;
		font-size: clamp(2.6rem, 6.7vw, 6.8rem);
		font-weight: 500;
		letter-spacing: -0.075em;
		line-height: 0.98;
	}

	.client-list {
		display: grid;
		grid-template-columns: repeat(16, minmax(0, 1fr));
		row-gap: clamp(2rem, 5vw, 5rem);
	}

	.client-row {
		position: relative;
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: repeat(16, minmax(0, 1fr));
		align-items: start;
		min-height: clamp(23rem, 38vw, 39rem);
		border-top: 1px solid rgb(40 40 43 / 20%);
	}

	.client-row:nth-child(1) .client-card {
		grid-column: 1 / 6;
	}

	.client-row:nth-child(2) .client-card {
		grid-column: 12 / 17;
		grid-row: 1;
		margin-top: calc(var(--portfolio-gutter) * 2);
	}

	.client-row:nth-child(3) .client-card {
		grid-column: 6 / 11;
		margin-top: calc(var(--portfolio-gutter) * 2);
	}

	.client-row:nth-child(1) .client-copy {
		grid-column: 7 / 13;
		margin-top: 10vw;
	}

	.client-row:nth-child(2) .client-copy {
		grid-column: 1 / 7;
		grid-row: 1;
		margin-top: 10vw;
	}

	.client-row:nth-child(3) .client-copy {
		grid-column: 12 / 17;
		margin-top: 10vw;
	}

	.client-card {
		position: relative;
		width: 100%;
		height: clamp(16rem, 30vw, 31rem);
		justify-self: center;
		perspective: 60rem;
		transform: rotate(var(--card-rotation));
	}

	.client-copy {
		position: relative;
		z-index: 2;
		max-width: 32rem;
		background: var(--portfolio-white);
	}

	.client-year {
		margin: 0;
	}

	.client-copy h3 {
		margin: 0.6rem 0 1rem;
		font-size: clamp(2rem, 4vw, 4rem);
		font-weight: 750;
		letter-spacing: -0.07em;
	}

	.client-copy p:last-child {
		margin: 0;
		font-size: clamp(0.9rem, 1.15vw, 1.1rem);
		line-height: 1.5;
	}

	@media (max-width: 811px) {
		.section-title {
			gap: 1rem;
		}

		.section-title .eyebrow,
		.section-title h2 {
			grid-column: 1 / -1;
		}

		.client-list {
			grid-template-columns: repeat(6, minmax(0, 1fr));
			row-gap: 0;
		}

		.client-row,
		.client-row.reverse {
			grid-template-columns: repeat(6, minmax(0, 1fr));
			row-gap: 1rem;
			min-height: 0;
			padding: 2rem 0;
		}

		.client-row:nth-child(n) .client-card,
		.client-row:nth-child(n) .client-copy {
			grid-column: 1 / -1;
			grid-row: auto;
			margin-top: 0;
		}

		.client-card {
			height: 80vw;
			max-height: 26rem;
		}
	}
</style>
