<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';

	let section: HTMLElement;
	let quote: HTMLHeadingElement;
	const quoteText =
		"When starting a new project, it's crucial to choose the appropriate tools. With prior experience in this area, I am confident in selecting the tools that will guide us to success.";
	const words = quoteText.split(' ');

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);
		const context = gsap.context(() => {
			const quoteWords = quote.querySelectorAll<HTMLElement>('.quote-word');
			gsap.set(quoteWords, { opacity: 0 });
			gsap.fromTo(
				quoteWords,
				{
					willChange: 'opacity, transform',
					z: () => gsap.utils.random(500, 950),
					opacity: 0,
					xPercent: () => gsap.utils.random(-100, 100),
					yPercent: () => gsap.utils.random(-10, 10),
					rotationX: () => gsap.utils.random(-90, 90)
				},
				{
					ease: 'expo',
					opacity: 1,
					rotationX: 0,
					rotationY: 0,
					xPercent: 0,
					yPercent: 0,
					z: 0,
					scrollTrigger: {
						trigger: section,
						scroller: document.getElementById('main-content') ?? undefined,
						start: 'top top',
						end: 'bottom bottom',
						scrub: true,
						invalidateOnRefresh: true
					},
					stagger: { each: 0.006, from: 'random' }
				}
			);
		}, section);
		return () => context.revert();
	});
</script>

<section class="quote-section" bind:this={section} aria-label="My approach">
	<h3 bind:this={quote} class="quote-text">
		{#each words as word, index (`${index}-${word}`)}
			<span class="quote-word">{word}{index < words.length - 1 ? '\u00a0' : ''}</span>
		{/each}
	</h3>
</section>

<style>
	.quote-section {
		position: relative;
		width: 100%;
		height: 300svh;
		background: var(--portfolio-white);
	}

	.quote-text {
		position: sticky;
		top: 0;
		display: flex;
		flex-wrap: wrap;
		min-height: 100svh;
		align-items: center;
		justify-content: center;
		margin: 0;
		padding: 0 var(--portfolio-gutter);
		font-size: clamp(2.4rem, 3.8vw, 4rem);
		font-weight: 550;
		letter-spacing: -0.06em;
		line-height: 1.2;
		text-align: center;
		perspective: 1000px;
	}

	.quote-word {
		display: inline-block;
		transform-style: preserve-3d;
	}

	@media (max-width: 811px) {
		.quote-section {
			height: 200svh;
		}

		.quote-text {
			display: block;
			padding: 0 var(--portfolio-gutter);
			font-size: clamp(2.2rem, 7vw, 3.2rem);
			text-align: left;
			line-height: 1.15;
		}
	}
</style>
