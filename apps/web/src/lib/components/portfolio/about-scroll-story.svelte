<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import { prefersReducedMotion } from '@mulverse/ui';
	import { mulverse } from '@mulverse/content/company';
	import { getLocale, getTextDirection } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';
	import AboutHeroScene from './about-hero-scene.svelte';
	import TeamSection from './team-section.svelte';

	const inlineDirection = getTextDirection(getLocale()) === 'rtl' ? -1 : 1;
	let teamActive = $state(false);
	let sceneProgress = $state(0);
	let experience: HTMLElement;
	let heroTitle: HTMLDivElement;
	let statementPanel: HTMLDivElement;
	let inlineBrand: HTMLSpanElement;
	let detailPanel: HTMLDivElement;
	let teamPanel: HTMLDivElement;
	let scrollCue: HTMLDivElement;
	let backgroundStages: (HTMLDivElement | undefined)[] = [];

	onMount(() => {
		if (prefersReducedMotion()) return;

		const mobileLayout = window.matchMedia('(max-width: 811px)').matches;
		gsap.registerPlugin(ScrollTrigger);
		const context = gsap.context(() => {
			gsap.set(statementPanel, { xPercent: 0, autoAlpha: 1 });
			gsap.set(heroTitle, {
				x: 0,
				y: 0,
				scale: 1,
				transformOrigin: inlineDirection === 1 ? 'left top' : 'right top'
			});
			const getBrandTransform = () => {
				const panelX = gsap.getProperty(statementPanel, 'xPercent');
				const panelOpacity = gsap.getProperty(statementPanel, 'autoAlpha');
				gsap.set(statementPanel, { xPercent: 0, autoAlpha: 1 });
				const titleBounds = heroTitle.getBoundingClientRect();
				const brandBounds = inlineBrand.getBoundingClientRect();
				gsap.set(statementPanel, { xPercent: panelX, autoAlpha: panelOpacity });
				if (!titleBounds.width || !titleBounds.height || !brandBounds.width || !brandBounds.height) {
					throw new Error('About scroll story brand targets have no measurable size.');
				}

				const scale = brandBounds.width / titleBounds.width;
				return {
					x:
						inlineDirection === 1
							? brandBounds.left - titleBounds.left
							: brandBounds.right - titleBounds.right,
					y:
						brandBounds.top +
						(brandBounds.height - titleBounds.height * scale) / 2 -
						titleBounds.top,
					scale
				};
			};
			const teamHeader = teamPanel.querySelector<HTMLElement>('.team-header');
			const teamMemberLabel = teamPanel.querySelector<HTMLElement>('.team-member-label');
			const teamName = teamPanel.querySelector<HTMLElement>('.team-member h3');
			const teamRole = teamPanel.querySelector<HTMLElement>('.team-role');
			const teamCopy = teamPanel.querySelector<HTMLElement>('.team-copy');
			const teamVisual = teamPanel.querySelector<HTMLElement>('.team-visual');
			if (
				!backgroundStages[0] ||
				!backgroundStages[1] ||
				!backgroundStages[2] ||
				!teamHeader ||
				!teamMemberLabel ||
				!teamName ||
				!teamRole ||
				!teamCopy ||
				!teamVisual
			) {
				throw new Error('About scroll story animation targets were not mounted.');
			}
			const teamTextTargets = [teamHeader, teamMemberLabel, teamName, teamRole, teamCopy];

			getBrandTransform();
			gsap.set(teamVisual, { transformPerspective: 1000, transformOrigin: 'center center' });

			gsap.set(statementPanel, { xPercent: inlineDirection * 105, autoAlpha: 0 });
			gsap.set(detailPanel, { xPercent: inlineDirection * 105, autoAlpha: 0 });
			gsap.set(teamPanel, { autoAlpha: 0 });
			gsap.set(teamTextTargets, { xPercent: inlineDirection * 16, autoAlpha: 0 });
			gsap.set(inlineBrand, { autoAlpha: 0 });
			gsap.set(backgroundStages, { opacity: 0 });

			const timeline = gsap.timeline({
				defaults: { ease: 'none' },
				scrollTrigger: {
					trigger: experience,
					scroller: document.getElementById('main-content') ?? undefined,
					start: 'top top',
					end: () => `+=${window.innerHeight * (mobileLayout ? 4.5 : 9)}`,
					pin: true,
					pinSpacing: true,
					scrub: mobileLayout ? 0.35 : 0.8,
					anticipatePin: 1,
					invalidateOnRefresh: true,
					onUpdate: (trigger) => {
						sceneProgress = trigger.progress;
						teamActive = trigger.progress >= 0.76 && trigger.progress < 1;
					}
				}
			});

			timeline
				.to(
					heroTitle,
					{
						x: () => getBrandTransform().x,
						y: () => getBrandTransform().y,
						scale: () => getBrandTransform().scale,
						duration: 0.12
					},
					0
				)
				.to(statementPanel, { xPercent: 0, autoAlpha: 1, duration: 0.14 }, 0)
				.to(backgroundStages[0], { opacity: 0.9, duration: 0.2 }, 0.1)
				.to(inlineBrand, { autoAlpha: 1, duration: 0.01 }, 0.11)
				.to(heroTitle, { autoAlpha: 0, duration: 0.01 }, 0.12)
				.to(
					statementPanel,
					{ xPercent: inlineDirection * -24, autoAlpha: 0, duration: 0.08 },
					0.57
				)
				.to(backgroundStages[0], { opacity: 0.3, duration: 0.16 }, 0.57)
				.to(backgroundStages[1], { opacity: 0.85, duration: 0.18 }, 0.62)
				.to(detailPanel, { xPercent: inlineDirection * -24, autoAlpha: 0, duration: 0.08 }, 0.76)
				.to(detailPanel, { xPercent: 0, autoAlpha: 1, duration: 0.14 }, 0.61)
				.to(backgroundStages[0], { opacity: 0, duration: 0.12 }, 0.7)
				.to(backgroundStages[1], { opacity: 0.32, duration: 0.16 }, 0.76)
				.to(backgroundStages[2], { opacity: 0.76, duration: 0.18 }, 0.78)
				.to(scrollCue, { autoAlpha: 0, duration: 0.025 }, 0.025)
				.to(teamPanel, { autoAlpha: 1, duration: 0.06 }, 0.76)
				.to(teamTextTargets, { xPercent: 0, autoAlpha: 1, duration: 0.1, stagger: 0.02 }, 0.78)
				.to(
					teamVisual,
					{
						x: () => Math.min(window.innerWidth * 0.016, 24),
						y: () => -Math.min(window.innerHeight * 0.012, 14),
						rotationY: 3,
						rotationX: -1.5,
						scale: 1.025,
						duration: 0.18
					},
					0.78
				)
				.to(teamPanel, { autoAlpha: 1, duration: 0.04 }, 0.96);
		}, experience);

		ScrollTrigger.refresh();
		let disposed = false;
		void document.fonts.ready.then(() => {
			if (!disposed) ScrollTrigger.refresh();
		});
		return () => {
			disposed = true;
			context.revert();
		};
	});
</script>

<section
	class="about-experience"
	class:rtl={inlineDirection === -1}
	bind:this={experience}
	aria-labelledby="about-title"
>
	<div class="hero-backgrounds" aria-hidden="true">
		<div class="hero-background hero-background--mist" bind:this={backgroundStages[0]}></div>
		<div class="hero-background hero-background--glow" bind:this={backgroundStages[1]}></div>
		<div class="hero-background hero-background--team" bind:this={backgroundStages[2]}></div>
	</div>
	<div class="hero-scene-depth">
		<AboutHeroScene progress={sceneProgress} />
	</div>

	<div class="brand-title" bind:this={heroTitle} aria-hidden="true">{mulverse.name}</div>
	<h1 class="visually-hidden" id="about-title">{m.about_page_title({ company: mulverse.name })}</h1>

	<div class="story-panel story-panel--statement" bind:this={statementPanel}>
		<p class="story-statement">
			{m.about_story_prefix()}<span class="brand-inline" bind:this={inlineBrand}>{mulverse.name}</span>{m.about_story_suffix()}
		</p>
	</div>

	<div class="story-panel story-panel--detail" bind:this={detailPanel}>
		<p class="story-detail-quote">{m.about_story_support()}</p>
		<p class="story-detail-copy">{m.about_description()}</p>
	</div>

	<div class="story-team" bind:this={teamPanel}>
		<TeamSection isActive={teamActive} />
	</div>

	<div class="scroll-cue" bind:this={scrollCue}>
		<span>{m.about_scroll_to_explore()}</span>
	</div>
</section>

<style>
	.about-experience {
		position: relative;
		isolation: isolate;
		height: 100svh;
		min-height: 36rem;
		overflow: hidden;
		padding: calc(var(--portfolio-nav-height) + var(--portfolio-layout-columns-gap) * 2)
			var(--portfolio-layout-margin) calc(var(--portfolio-layout-columns-gap) * 1.5);
		background:
			radial-gradient(
				ellipse at 52% 43%,
				color-mix(in srgb, var(--portfolio-mesh-accent-1) 24%, transparent),
				transparent 48%
			),
			linear-gradient(
				132deg,
				var(--portfolio-fluid-background),
				var(--portfolio-wave-color-2) 54%,
				var(--portfolio-wave-color-3)
			);
		color: var(--portfolio-white);
	}

	.hero-backgrounds,
	.hero-background,
	.hero-scene-depth {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.hero-backgrounds {
		z-index: 0;
		overflow: hidden;
	}

	.hero-background {
		opacity: 0;
	}

	.hero-background--mist {
		background:
			radial-gradient(
				ellipse at 28% 42%,
				color-mix(in srgb, var(--portfolio-mesh-accent-4) 48%, transparent),
				transparent 46%
			),
			linear-gradient(
				132deg,
				var(--portfolio-wave-color-3),
				var(--portfolio-fluid-background) 48%,
				var(--portfolio-wave-color-1)
			);
	}

	.hero-background--glow {
		background:
			radial-gradient(
				ellipse at 72% 38%,
				color-mix(in srgb, var(--portfolio-mesh-accent-1) 34%, transparent),
				transparent 48%
			),
			linear-gradient(
				128deg,
				var(--portfolio-wave-color-3),
				var(--portfolio-wave-color-2) 50%,
				var(--portfolio-fluid-background)
			);
	}

	.hero-background--team {
		background:
			radial-gradient(
				ellipse at 48% 58%,
				color-mix(in srgb, var(--portfolio-mesh-accent-2) 12%, transparent),
				transparent 56%
			),
			linear-gradient(180deg, #090a0d 0%, #111116 52%, #08090c 100%);
	}

	.hero-scene-depth {
		z-index: 1;
		transform-origin: center;
	}

	.brand-title {
		position: absolute;
		z-index: 3;
		inset-block-end: clamp(5rem, 10vh, 8rem);
		inset-inline-start: var(--portfolio-layout-margin);
		margin-inline-start: -0.055em;
		font-size: clamp(6rem, 19.5vw, 45rem);
		font-weight: var(--portfolio-weight-semibold);
		letter-spacing: -0.085em;
		line-height: 0.76;
		text-transform: uppercase;
		white-space: nowrap;
		transform-origin: left top;
	}

	.story-panel {
		position: absolute;
		z-index: 3;
		inset-inline: var(--portfolio-layout-margin);
		visibility: visible;
		opacity: 1;
	}

	.story-panel--statement {
		inset-block-start: 53%;
		display: grid;
		grid-template-columns: repeat(var(--portfolio-layout-columns-count), minmax(0, 1fr));
		column-gap: var(--portfolio-layout-columns-gap);
	}

	.story-statement {
		grid-column: 1 / 14;
		max-width: 20ch;
		margin: 0;
		font-size: clamp(2rem, 4vw, 4.5rem);
		font-weight: var(--portfolio-weight-medium);
		letter-spacing: var(--portfolio-tracking-heading);
		line-height: 0.98;
		text-transform: uppercase;
		text-align: start;
	}

	.brand-inline {
		display: inline-block;
		font-weight: var(--portfolio-weight-semibold);
		letter-spacing: -0.085em;
		white-space: nowrap;
	}

	.story-panel--detail {
		inset-block: 18% 14%;
		display: grid;
		grid-template-columns: repeat(var(--portfolio-layout-columns-count), minmax(0, 1fr));
		align-content: space-between;
		column-gap: var(--portfolio-layout-columns-gap);
	}

	.story-detail-quote {
		grid-column: 2 / 11;
		max-width: 22ch;
		margin: 0;
		font-size: clamp(1.75rem, 3.8vw, 4.25rem);
		font-weight: var(--portfolio-weight-medium);
		letter-spacing: var(--portfolio-tracking-heading);
		line-height: 1.05;
	}

	.story-detail-copy {
		grid-column: 10 / -1;
		justify-self: end;
		max-width: 34rem;
		margin: 0;
		font-size: var(--portfolio-type-lead);
		font-weight: var(--portfolio-weight-medium);
		line-height: var(--portfolio-leading-copy);
		text-align: end;
	}

	.story-team {
		position: absolute;
		z-index: 3;
		inset: 0;
		height: 100%;
		overflow: hidden;
	}

	:global(.story-team .team-section) {
		height: 100%;
		min-height: 100%;
	}

	:global(.story-team .team-stage) {
		min-height: 0;
	}

	.scroll-cue {
		position: absolute;
		z-index: 5;
		inset-block-end: clamp(1.5rem, 4vh, 2.5rem);
		inset-inline-end: var(--portfolio-layout-margin);
		font-size: clamp(0.875rem, 1.3vw, 1.125rem);
		letter-spacing: 0.04em;
		white-space: nowrap;
		text-transform: uppercase;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		clip-path: inset(50%);
	}

	.about-experience.rtl .story-statement,
	.about-experience.rtl .story-detail-quote {
		letter-spacing: 0;
	}

	.about-experience.rtl .story-detail-copy {
		justify-self: start;
		text-align: start;
	}

	@media (max-width: 811px) {
		.about-experience {
			min-height: 34rem;
			padding-top: calc(var(--portfolio-nav-height) + var(--portfolio-layout-columns-gap) * 1.5);
		}

		.brand-title {
			inset-inline: 0;
			width: 100%;
			margin: 0;
			font-size: clamp(3rem, 17.5vw, 8rem);
			letter-spacing: -0.075em;
			text-align: center;
		}

		.story-panel--statement {
			inset-block-start: 16%;
		}

		.story-statement {
			grid-column: 1 / -1;
			max-width: 10ch;
			font-size: clamp(1.75rem, 8vw, 3.25rem);
		}

		.story-panel--detail {
			inset-block: 22% 12%;
			grid-template-columns: 1fr;
			row-gap: var(--portfolio-layout-columns-gap);
		}

		.story-detail-quote,
		.story-detail-copy {
			grid-column: 1;
		}

		.story-detail-quote {
			font-size: clamp(1.75rem, 7.5vw, 3rem);
		}

		.story-detail-copy {
			width: 100%;
			max-width: 28rem;
		}

		.scroll-cue {
			inset-inline: 0;
			text-align: center;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(html:not([data-motion='always'])) .about-experience {
			display: flex;
			height: auto;
			min-height: 100svh;
			flex-direction: column;
			gap: calc(var(--portfolio-layout-columns-gap) * 2);
			overflow: visible;
			padding-block: calc(var(--portfolio-nav-height) + var(--portfolio-layout-columns-gap) * 2);
		}

		:global(html:not([data-motion='always'])) .brand-title,
		:global(html:not([data-motion='always'])) .story-panel,
		:global(html:not([data-motion='always'])) .story-team {
			position: relative;
			inset: auto;
			width: 100%;
			height: auto;
			transform: none;
			visibility: visible;
			opacity: 1;
		}

		:global(html:not([data-motion='always'])) .brand-title {
			margin-block: var(--portfolio-layout-columns-gap);
			font-size: clamp(3.25rem, 15.5vw, 8rem);
		}

		:global(html:not([data-motion='always'])) .story-panel--statement,
		:global(html:not([data-motion='always'])) .story-panel--detail {
			display: block;
		}

		:global(html:not([data-motion='always'])) .story-panel--detail {
			display: grid;
			gap: var(--portfolio-layout-columns-gap);
		}

		:global(html:not([data-motion='always'])) .brand-inline {
			opacity: 1;
		}

		:global(html:not([data-motion='always'])) .story-team {
			min-height: 100svh;
		}

		:global(html:not([data-motion='always'])) .scroll-cue {
			display: none;
		}

		:global(html:not([data-motion='always'])) .hero-backgrounds,
		:global(html:not([data-motion='always'])) .hero-scene-depth {
			position: absolute;
			inset-block-start: 0;
			height: 100svh;
		}
	}
</style>
