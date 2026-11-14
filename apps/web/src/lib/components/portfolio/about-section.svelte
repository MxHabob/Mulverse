<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import CtaButton from './cta-button.svelte';

	let section: HTMLElement;
	let quote: HTMLParagraphElement;

	function appearTitle(node: HTMLElement) {
		Array.from(node.children).forEach((child, index) => {
			if (child instanceof HTMLElement) {
				child.style.setProperty('--i', String(index + 1));
			}
		});

		const observer = new IntersectionObserver(([entry]) => {
			if (entry && entry.boundingClientRect.top > 0) {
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
		const mobile = window.matchMedia('(max-width: 811px)');
		let context: gsap.Context | undefined;
		const setup = (): void => {
			context?.revert();
			if (mobile.matches) return;
			context = gsap.context(() => {
				gsap.fromTo(
					quote,
					{ top: '-20vw' },
					{
						top: '20vw',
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
			<h2 class="about-title title-animation" use:appearTitle>
				<span class="title-mask"><span>Hey, My name's</span></span>
				<span class="title-mask"><span>Evangelos Giatsidis!</span></span>
		</h2>
	</div>

	<div class="about-content page-grid">
			<p class="about-quote title-animation" bind:this={quote} use:appearTitle>
				<span class="title-mask"><span>“My solo learning journey as a self-taught</span></span>
				<span class="title-mask"><span>developer empowers me to solve problems</span></span>
				<span class="title-mask"><span>creatively and efficiently, supporting the</span></span>
				<span class="title-mask"><span>successful completion of your project goals”</span></span>
			</p>
		<div class="portrait">
				<img
					src="/portfolio/giats/front.webp"
					alt="Evangelos Giatsidis"
					loading="eager"
					fetchpriority="high"
				/>
		</div>
		<div class="about-description">
				<p class="description-lines desktop-lines title-animation" use:appearTitle>
					<span class="title-mask"><span>A passionate front-end developer hailing from Greece.</span></span>
					<span class="title-mask"><span>With a strong eye for design and a dedication to</span></span>
					<span class="title-mask"><span>creating seamless user experiences. I specialize in</span></span>
					<span class="title-mask"><span>bringing web applications to life with clean and efficient</span></span>
					<span class="title-mask"><span>code.</span></span>
				</p>
				<p class="description-lines mobile-lines title-animation" use:appearTitle>
					<span class="title-mask"><span>A passionate front-end developer hailing from Greece. With a</span></span>
					<span class="title-mask"><span>strong eye for design and a dedication to creating seamless</span></span>
					<span class="title-mask"><span>user experiences. I specialize in bringing web applications to life</span></span>
					<span class="title-mask"><span>with clean and efficient code.</span></span>
				</p>
				<div class="text-link">
					<CtaButton href="/about" label="ABOUT ME" />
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
		position: relative;
	}

	.about-title {
		display: flex;
		flex-direction: column;
		font-size: 6.7vw;
		font-weight: 650;
		line-height: 1.2;
	}

	.title-animation > .title-mask {
		display: block;
		overflow: hidden;
	}

	.title-animation > .title-mask > span {
		display: block;
		transform: translateY(100%) skewY(1deg);
		transition: transform 0.45s ease-out;
		transition-delay: calc(50ms * var(--i));
	}

	:global(.title-animation.visible > .title-mask > span) {
		transform: translateY(0) skewY(0);
	}

	.about-content {
		margin-top: calc(var(--portfolio-layout-columns-gap) * 2);
		align-items: center;
	}

	.about-quote {
		position: relative;
		grid-column: 3 / 7;
		font-size: 1.15vw;
		font-weight: 550;
		font-style: italic;
		line-height: 1.4;
	}

	.portrait {
		position: relative;
		grid-column: 9 / 17;
		overflow: hidden;
		height: 53vw;
		border-radius: var(--portfolio-layout-columns-gap);
		background: var(--portfolio-gray);
	}

	.portrait img {
		width: 100%;
		height: 100%;
		object-fit: cover;
			object-position: center;
	}

	.about-description {
		grid-column: 9 / 15;
			font-size: 1.5vw;
			font-weight: 550;
			line-height: 1.4;
	}

	.text-link {
			width: max-content;
			margin-top: var(--portfolio-layout-columns-gap);
	}

	@media (max-width: 811px) {
			.about-section {
				padding-top: calc(var(--portfolio-layout-columns-gap) * 4);
			}

			.about-title {
				font-size: 9.4vw;
				line-height: 1.3;
			}

		.about-content {
				row-gap: var(--portfolio-layout-columns-gap);
		}

			.portrait {
				grid-row: 1;
			grid-column: 1 / -1;
				height: 110vw;
				border-radius: calc(var(--portfolio-layout-columns-gap) * 0.5);
		}

		.about-quote {
				grid-row: 2;
				grid-column: 2 / 6;
				margin-top: var(--portfolio-layout-columns-gap);
				font-size: 3.1vw;
		}

		.about-description {
				grid-row: 3;
				grid-column: 1 / -1;
				margin-top: var(--portfolio-layout-columns-gap);
				font-size: 3.4vw;
			}

			.desktop-lines {
				display: none;
			}
	}

	@media (min-width: 812px) {
			.mobile-lines {
				display: none;
			}
	}
</style>
