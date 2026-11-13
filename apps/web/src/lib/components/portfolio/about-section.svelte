<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import CtaButton from './cta-button.svelte';
	import { reveal, revealWords } from './motion.js';

	let section: HTMLElement;
	let quote: HTMLParagraphElement;

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);
		const mobile = window.matchMedia('(max-width: 811px)');
		let context: gsap.Context | undefined;
		const setup = (): void => {
			context?.revert();
			if (mobile.matches) return;
			context = gsap.context(() => {
				gsap.fromTo(
					quote,
					{ y: '-20vw' },
					{
						y: '20vw',
						ease: 'none',
						scrollTrigger: {
							trigger: section,
							scroller: document.getElementById('main-content') ?? undefined,
							start: 'top bottom',
							end: 'bottom top',
							scrub: true,
							invalidateOnRefresh: true
						}
					}
				);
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

<section class="about-section" id="about" bind:this={section}>
	<div class="about-heading">
		<p class="eyebrow">A LITTLE ABOUT ME</p>
		<h2 use:revealWords>
			<span class="heading-line" data-word>Hey, My name's</span>
			<span class="heading-line" data-word>Evangelos Giatsidis!</span>
		</h2>
	</div>

	<div class="about-content page-grid">
		<p class="about-quote" bind:this={quote}>
			“My solo learning journey as a self-taught developer empowers me to solve problems creatively
			and efficiently, supporting the successful completion of your project goals.”
		</p>
		<div class="portrait">
			<img src="/portfolio/giats/front.webp" alt="Evangelos Giatsidis" loading="lazy" />
			<span class="portrait-caption">THESSALONIKI, GREECE · 40°38' N 22°56' E</span>
		</div>
		<div class="about-description">
			<p use:reveal>
				A passionate front-end developer hailing from Greece, with a strong eye for design and a
				dedication to creating seamless user experiences.
			</p>
			<p use:reveal>
				I specialize in bringing web applications to life with clean and efficient code.
			</p>
			<div class="text-link">
				<CtaButton href="/about" label="About me" />
			</div>
		</div>
	</div>
</section>

<style>
	.about-section {
		position: relative;
		padding: calc(var(--portfolio-layout-columns-gap) * 6) var(--portfolio-layout-margin)
			calc(var(--portfolio-layout-columns-gap) * 2);
		background: var(--portfolio-white);
		box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.5) var(--portfolio-white);
	}

	.about-heading {
		margin-bottom: clamp(3rem, 7vw, 7rem);
	}

	.eyebrow {
		margin-bottom: 1.5rem;
		font-size: 0.7rem;
		letter-spacing: 0.12em;
	}

	.about-heading h2 {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		font-size: clamp(3rem, 7vw, 7rem);
		font-weight: 500;
		letter-spacing: -0.075em;
		line-height: 1.05;
	}

	.about-heading h2 span {
		font-weight: 650;
	}

	.heading-line {
		display: block;
	}

	.about-content {
		align-items: center;
	}

	.about-quote {
		grid-column: 2 / 7;
		align-self: start;
		padding-top: 15%;
		font-size: clamp(1.05rem, 1.7vw, 1.7rem);
		font-style: italic;
		letter-spacing: -0.03em;
		line-height: 1.3;
	}

	.portrait {
		position: relative;
		grid-column: 9 / 17;
		overflow: hidden;
		aspect-ratio: 0.82;
		border-radius: clamp(0.75rem, 1.5vw, 1.5rem);
		background: var(--portfolio-gray);
	}

	.portrait img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center 30%;
		transition: transform 700ms cubic-bezier(0.2, 0.7, 0.1, 1);
	}

	.portrait:hover img {
		transform: scale(1.035);
	}

	.portrait-caption {
		position: absolute;
		right: 1rem;
		bottom: 1rem;
		left: 1rem;
		color: white;
		font-size: 0.62rem;
		letter-spacing: 0.12em;
		text-shadow: 0 1px 5px rgb(0 0 0 / 70%);
	}

	.about-description {
		grid-column: 9 / 15;
		max-width: 35rem;
		padding-top: clamp(2rem, 4vw, 4rem);
		font-size: clamp(0.95rem, 1.15vw, 1.15rem);
		line-height: 1.55;
	}

	.about-description p + p {
		margin-top: 1em;
	}

	.text-link {
		margin-top: 1.5rem;
	}

	@media (max-width: 811px) {
		.about-content {
			gap: 1.5rem;
		}

		.about-quote,
		.portrait,
		.about-description {
			grid-column: 1 / -1;
		}

		.about-quote {
			max-width: 30rem;
			padding-top: 0;
			padding-bottom: 1rem;
		}

		.portrait {
			aspect-ratio: 0.95;
		}

		.about-description {
			padding-top: 0.5rem;
		}
	}
</style>
