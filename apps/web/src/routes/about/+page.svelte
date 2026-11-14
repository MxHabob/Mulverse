<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import AboutWorkSection from '#lib/components/portfolio/about-work-section.svelte';
	import { reveal } from '#lib/components/portfolio/motion.js';
	import { process, services } from './about-data.js';

	let hero: HTMLElement;
	let heroImage: HTMLDivElement;

	const desktopQuote = [
		"The front-end developer's role is like a",
		'kind host, ensuring visitors have',
		'a smooth and enjoyable experience.'
	];
	const mobileQuote = [
		"The front-end developer's role",
		'is like a kind host, ensuring',
		'visitors have a smooth and',
		'enjoyable experience.'
	];

	const desktopStory = [
		"Hey there! I'm a 26-year-old front-end developer from Greece with a",
		'passion for crafting amazing digital experiences. I studied software',
		'engineering to deepen my understanding of how to build sleek and',
		'efficient websites and apps.',
		"When I'm not busy coding, you'll often find me soaking up inspiration from",
		"the world of design. Whether it's exploring new color palettes or refining",
		'user interfaces, I love bringing creativity into my work.',
		"When I'm not immersed in coding, I enjoy staying active. I love swimming,",
		'rowing, and playing intense PC games to relax and recharge.',
		"I'm looking forward to collaborating and creating something great!",
		'Evangelos Giatsidis.'
	];
	const mobileStory = [
		"Hey there! I'm a 26-year-old front-end developer from Greece",
		'with a passion for crafting amazing digital experiences. I studied',
		'software engineering to deepen my understanding of how to',
		'build sleek and efficient websites and apps.',
		"When I'm not busy coding, you'll often find me soaking up",
		"inspiration from the world of design. Whether it's exploring new",
		'color palettes or refining user interfaces, I love bringing',
		'creativity into my work.',
		"When I'm not immersed in coding, I enjoy staying active. I love",
		'swimming, rowing, and playing intense PC games to relax',
		'and recharge.',
		"I'm looking forward to collaborating and creating something",
		'great!',
		'Evangelos Giatsidis.'
	];

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);

		const mobile = window.matchMedia('(max-width: 811px)');
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		let context: gsap.Context | undefined;

		const setupParallax = (): void => {
			context?.revert();
			if (reducedMotion.matches) return;

			context = gsap.context(() => {
				gsap.fromTo(
					heroImage,
					{ yPercent: mobile.matches ? 0 : -10 },
					{
						yPercent: 20,
						ease: 'none',
						scrollTrigger: {
							trigger: hero,
							scroller: document.getElementById('main-content') ?? undefined,
							start: 'top top',
							end: () => `bottom+=${window.innerHeight * 0.35}`,
							scrub: true,
							invalidateOnRefresh: true
						}
					}
				);
			}, hero);
		};

		setupParallax();
		mobile.addEventListener('change', setupParallax);
		reducedMotion.addEventListener('change', setupParallax);

		return () => {
			mobile.removeEventListener('change', setupParallax);
			reducedMotion.removeEventListener('change', setupParallax);
			context?.revert();
		};
	});
</script>

<svelte:head>
	<title>Giats - About</title>
	<meta
		name="description"
		content="Learn about my journey, values, and commitment to quality web and app solutions."
	/>
</svelte:head>

<div id="top" class="about-page">
	<section class="about-hero" bind:this={hero}>
		<div class="hero-image" bind:this={heroImage}>
			<img src="/portfolio/giats/back.webp" alt="Evangelos Giatsidis Back" fetchpriority="high" />
		</div>
		<div class="hero-copy">
			<h1>Creating pixel-perfect interfaces from design to deployment.</h1>
		</div>
	</section>

	<section class="overview">
		<div class="overview-quote" use:reveal>
			{#each desktopQuote as line (line)}
				<p class="desktop-copy">{line}</p>
			{/each}
			{#each mobileQuote as line (line)}
				<p class="mobile-copy">{line}</p>
			{/each}
		</div>
		<p class="story-label" use:reveal><span>Some words</span></p>
		<div class="story-copy" use:reveal>
			{#each mobileStory as line, index (`${index}-${line}`)}
				<p class:story-spaced={index === 4 || index === 8 || index === 11 || index === 13} class="story-line mobile-copy">
					{line}
				</p>
			{/each}
			{#each desktopStory as line, index (`desktop-${index}-${line}`)}
				<p class:story-spaced={index === 4 || index === 7 || index === 9 || index === 10} class="story-line desktop-copy">
					{line}
				</p>
			{/each}
		</div>
	</section>

	<AboutWorkSection title="Services" variant="services" categories={services} />
	<AboutWorkSection title="Process" variant="process" categories={process} />
</div>

<style>
	.about-page {
		background: transparent;
		color: var(--portfolio-ink);
	}

	.about-page :global(section) {
		box-shadow: none;
	}

	.about-hero {
		position: relative;
		display: flex;
		width: 100%;
		height: 140svh;
		align-items: flex-end;
		overflow: hidden;
		padding: 0 var(--portfolio-layout-margin) 50svh;
		background: var(--portfolio-ink);
	}

	.hero-image {
		position: absolute;
		inset: 0;
		height: 145svh;
		overflow: hidden;
		will-change: transform;
	}

	.hero-image img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center;
	}

	.hero-copy {
		position: relative;
		z-index: 1;
		width: min(70%, 70rem);
		color: var(--portfolio-white);
	}

	.hero-copy h1 {
		margin: 0;
		font-size: 4.7vw;
		font-weight: 550;
		letter-spacing: -0.055em;
		line-height: 1.2;
	}

	.overview {
		display: grid;
		grid-template-columns: repeat(var(--portfolio-layout-columns-count), minmax(0, 1fr));
		gap: var(--portfolio-layout-columns-gap);
		padding: calc(var(--portfolio-layout-columns-gap) * 6) var(--portfolio-layout-margin);
		background: var(--portfolio-white);
	}

	.overview-quote {
		grid-column: 5 / 16;
		font-size: clamp(1.7rem, 3.8vw, 4.25rem);
		font-weight: 550;
		letter-spacing: -0.055em;
		line-height: 1.3;
	}

	.overview-quote p,
	.story-copy p {
		margin: 0;
	}

	.story-label {
		grid-column: 5 / 8;
		margin: calc(var(--portfolio-layout-columns-gap) * 2) 0 0;
		font-size: 1.15vw;
		font-style: italic;
		line-height: 1.4;
	}

	.story-copy {
		grid-column: 8 / 16;
		margin-top: calc(var(--portfolio-layout-columns-gap) * 2);
		font-size: 1.5vw;
		font-weight: 550;
		line-height: 1.4;
	}

	.story-line {
		display: block;
	}

	.story-spaced {
		margin-top: var(--portfolio-layout-columns-gap) !important;
	}

	.mobile-copy {
		display: none;
	}

	@media (max-width: 811px) {
		.about-hero {
			height: 93svh;
			padding: 0 var(--portfolio-layout-margin) 20svh;
		}

		.hero-image {
			height: 96svh;
		}

		.hero-copy {
			width: 100%;
		}

		.hero-copy h1 {
			font-size: 7.6vw;
			line-height: 1.2;
		}

		.overview {
			padding-top: calc(var(--portfolio-layout-columns-gap) * 4);
			row-gap: var(--portfolio-layout-columns-gap);
		}

		.overview-quote {
			grid-column: 1 / 7;
			font-size: 7vw;
			line-height: 1.3;
		}

		.story-label {
			grid-column: 1 / 7;
			margin-top: var(--portfolio-layout-columns-gap);
			font-size: 3.1vw;
		}

		.story-copy {
			grid-column: 1 / 7;
			margin-top: 0;
			font-size: 3.4vw;
		}

		.desktop-copy {
			display: none;
		}

		.mobile-copy {
			display: block;
		}

		.story-spaced {
			margin-top: var(--portfolio-layout-columns-gap) !important;
		}
	}
</style>
