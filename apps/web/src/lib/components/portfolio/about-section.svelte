<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import { prefersReducedMotion } from '@mulverse/ui';
	import { m } from '#lib/paraglide/messages.js';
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
			if (mobile.matches || prefersReducedMotion()) return;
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
						{#each [m.about_title_line_one(), m.about_title_line_two()] as line (line)}
						<span class="title-mask"><span>{line}</span></span>
					{/each}
		</h2>
	</div>

	<div class="about-content page-grid">
			<p class="about-quote title-animation" bind:this={quote} use:appearTitle>
				<span class="title-mask"><span>{m.about_quote()}</span></span>
			</p>
			<div class="portrait" aria-hidden="true"></div>
		<div class="about-description">
				<p>{m.about_description()}</p>
				<div class="text-link">
					<CtaButton href="/about" label={m.about_button()} />
				</div>
			</div>
	</div>
</section>

<style>
	.about-section {
		position: relative;
		padding: calc(var(--portfolio-layout-columns-gap) * 6) var(--portfolio-layout-margin)
			calc(var(--portfolio-layout-columns-gap) * 2);
		background: var(--portfolio-surface);
		box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.5) var(--portfolio-surface);
	}

	.about-heading {
		position: relative;
	}

	.about-title {
		display: flex;
		flex-direction: column;
		font-size: var(--portfolio-type-display);
		font-weight: var(--portfolio-weight-semibold);
		letter-spacing: var(--portfolio-tracking-display);
		line-height: var(--portfolio-leading-display);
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
		font-size: var(--portfolio-type-body);
		font-weight: var(--portfolio-weight-medium);
		font-style: italic;
		line-height: var(--portfolio-leading-copy);
	}

	.portrait {
		position: relative;
		grid-column: 9 / 17;
		overflow: hidden;
		height: 53vw;
		border-radius: var(--portfolio-layout-columns-gap);
		background:
			radial-gradient(
				ellipse at 70% 30%,
				color-mix(in srgb, var(--portfolio-mesh-accent-1) 48%, transparent),
				transparent 30%
			),
			radial-gradient(
				ellipse at 30% 70%,
				color-mix(in srgb, var(--portfolio-mesh-glass) 22%, transparent),
				transparent 32%
			),
			linear-gradient(
				145deg,
				var(--portfolio-fluid-background),
				var(--portfolio-wave-color-2) 55%,
				#08080a
			);
	}

	.about-description {
		grid-column: 9 / 15;
		font-size: var(--portfolio-type-lead);
		font-weight: var(--portfolio-weight-medium);
		line-height: var(--portfolio-leading-copy);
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
				font-size: var(--portfolio-type-display);
				line-height: var(--portfolio-leading-display);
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
				font-size: var(--portfolio-type-body);
		}

		.about-description {
				grid-row: 3;
				grid-column: 1 / -1;
				margin-top: var(--portfolio-layout-columns-gap);
				font-size: var(--portfolio-type-lead);
			}

	}
</style>
