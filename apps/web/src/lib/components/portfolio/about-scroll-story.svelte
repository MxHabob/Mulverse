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
	let topline: HTMLDivElement;
	let statementPanel: HTMLDivElement;
	let inlineBrand: HTMLSpanElement;
	let detailPanel: HTMLDivElement;
	let teamPanel: HTMLDivElement;
	let progressFill: HTMLSpanElement;
	let scrollCue: HTMLDivElement;
	let backgroundStages: (HTMLDivElement | undefined)[] = [];

	onMount(() => {
		if (prefersReducedMotion()) return;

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
				if (!titleBounds.width || !brandBounds.width) {
					throw new Error('About scroll story brand targets have no measurable size.');
				}

				return {
					x:
						inlineDirection === 1
							? brandBounds.left - titleBounds.left
							: brandBounds.right - titleBounds.right,
					y: brandBounds.top - titleBounds.top,
					scale: brandBounds.width / titleBounds.width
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
					end: () => `+=${window.innerHeight * 8}`,
					pin: true,
					pinSpacing: true,
					scrub: 1.2,
					anticipatePin: 1,
					invalidateOnRefresh: true,
					onUpdate: (trigger) => {
						sceneProgress = trigger.progress;
						teamActive = trigger.progress >= 0.77 && trigger.progress < 1;
					}
				}
			});

			timeline
				.to(progressFill, { scaleX: 1, duration: 1 }, 0)
				.to(
					heroTitle,
					{
						x: () => getBrandTransform().x,
						y: () => getBrandTransform().y,
						scale: () => getBrandTransform().scale,
						duration: 0.22
					},
					0.08
				)
				.to(statementPanel, { xPercent: 0, autoAlpha: 1, duration: 0.22 }, 0.08)
				.to(backgroundStages[0], { opacity: 0.9, duration: 0.2 }, 0.12)
				.to(inlineBrand, { autoAlpha: 1, duration: 0.01 }, 0.31)
				.to(heroTitle, { autoAlpha: 0, duration: 0.01 }, 0.31)
				.to(statementPanel, { xPercent: inlineDirection * -24, autoAlpha: 0, duration: 0.08 }, 0.34)
				.to(backgroundStages[0], { opacity: 0.3, duration: 0.2 }, 0.39)
				.to(backgroundStages[1], { opacity: 0.85, duration: 0.22 }, 0.42)
				.to(detailPanel, { xPercent: inlineDirection * -24, autoAlpha: 0, duration: 0.08 }, 0.61)
				.to(detailPanel, { xPercent: 0, autoAlpha: 1, duration: 0.14 }, 0.43)
				.to(backgroundStages[0], { opacity: 0, duration: 0.16 }, 0.55)
				.to(backgroundStages[1], { opacity: 0.32, duration: 0.2 }, 0.63)
				.to(backgroundStages[2], { opacity: 0.76, duration: 0.22 }, 0.63)
				.to(topline, { autoAlpha: 0, duration: 0.1 }, 0.68)
				.to(scrollCue, { autoAlpha: 0, duration: 0.1 }, 0.7)
				.to(teamPanel, { autoAlpha: 1, duration: 0.06 }, 0.71)
				.to(teamTextTargets, { xPercent: 0, autoAlpha: 1, duration: 0.14, stagger: 0.045 }, 0.77)
				.to(
					teamVisual,
					{
						x: () => Math.min(window.innerWidth * 0.016, 24),
						y: () => -Math.min(window.innerHeight * 0.012, 14),
						rotationY: 3,
						rotationX: -1.5,
						scale: 1.025,
						duration: 0.28
					},
					0.72
				);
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

<section class="about-experience" bind:this={experience} aria-labelledby="about-title">
	<div class="hero-backgrounds" aria-hidden="true">
		<div class="hero-background hero-background--mist" bind:this={backgroundStages[0]}></div>
		<div class="hero-background hero-background--glow" bind:this={backgroundStages[1]}></div>
		<div class="hero-background hero-background--team" bind:this={backgroundStages[2]}></div>
	</div>
	<div class="hero-scene-depth">
		<AboutHeroScene progress={sceneProgress} />
	</div>

	<div class="hero-topline" bind:this={topline}>
		<p class="hero-category">{m.company_category()}</p>
		<p class="hero-index">01</p>
	</div>

	<div class="brand-title" bind:this={heroTitle} aria-hidden="true">{mulverse.name}</div>
	<h1 class="visually-hidden" id="about-title">{m.about_page_title({ company: mulverse.name })}</h1>

	<div class="story-panel story-panel--statement" bind:this={statementPanel}>
		<p class="story-kicker">{m.company_category()}</p>
		<p class="story-statement">
			<span class="brand-inline" bind:this={inlineBrand}>{mulverse.name}</span>{m.about_story_suffix()}
		</p>
	</div>

	<div class="story-panel story-panel--detail" bind:this={detailPanel}>
		<p class="story-detail-quote">{m.company_vision()}</p>
		<p class="story-detail-copy">{m.about_description()}</p>
	</div>

	<div class="story-team" bind:this={teamPanel}>
		<TeamSection isActive={teamActive} />
	</div>

	<div class="scroll-cue" bind:this={scrollCue}>
		<span>{m.hero_scroll_down()}</span>
		<span class="scroll-progress" aria-hidden="true">
			<span bind:this={progressFill} class="scroll-progress-fill"></span>
		</span>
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

	.hero-topline {
		position: absolute;
		z-index: 4;
		inset-block-start: calc(var(--portfolio-nav-height) + var(--portfolio-layout-columns-gap) * 2);
		inset-inline: var(--portfolio-layout-margin);
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--portfolio-layout-columns-gap);
	}

	.hero-category,
	.hero-index {
		margin: 0;
		font-size: var(--portfolio-type-label);
		letter-spacing: var(--portfolio-tracking-label);
		text-transform: uppercase;
	}

	.hero-index {
		color: var(--portfolio-mesh-accent-2);
	}

	.brand-title {
		position: absolute;
		z-index: 3;
		inset-block-end: calc(var(--portfolio-layout-columns-gap) * 2);
		inset-inline-start: var(--portfolio-layout-margin);
		margin: 0 0 0 -0.055em;
		font-size: clamp(4.25rem, 16.4vw, 18rem);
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
		inset-block-start: 24%;
		display: grid;
		grid-template-columns: repeat(var(--portfolio-layout-columns-count), minmax(0, 1fr));
		column-gap: var(--portfolio-layout-columns-gap);
	}

	.story-kicker {
		grid-column: 2 / 6;
		margin: 0 0 calc(var(--portfolio-layout-columns-gap) * 0.8);
		font-size: var(--portfolio-type-label);
		letter-spacing: var(--portfolio-tracking-label);
		text-transform: uppercase;
	}

	.story-statement {
		grid-column: 2 / 14;
		max-width: 15ch;
		margin: 0;
		font-size: clamp(2.6rem, 7.3vw, 8rem);
		font-weight: var(--portfolio-weight-medium);
		letter-spacing: var(--portfolio-tracking-heading);
		line-height: 0.98;
	}

	.brand-inline {
		display: inline-block;
		font-weight: var(--portfolio-weight-semibold);
		letter-spacing: -0.06em;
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
		max-width: 15ch;
		margin: 0;
		font-size: clamp(2.5rem, 6.2vw, 7rem);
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
		inset-block-end: calc(var(--portfolio-layout-columns-gap) * 1.5);
		inset-inline-end: var(--portfolio-layout-margin);
		display: flex;
		width: min(100%, 16rem);
		flex-direction: column;
		align-items: center;
		font-size: var(--portfolio-type-label);
		letter-spacing: var(--portfolio-tracking-label);
		text-transform: uppercase;
	}

	.scroll-progress {
		width: 100%;
		height: 1px;
		margin-top: calc(var(--portfolio-layout-columns-gap) * 0.45);
		overflow: hidden;
		background: color-mix(in srgb, var(--portfolio-white) 28%, transparent);
	}

	.scroll-progress-fill {
		display: block;
		width: 100%;
		height: 100%;
		background: var(--portfolio-white);
		transform: scaleX(0);
		transform-origin: var(--inline-start) center;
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

	@media (max-width: 811px) {
		.about-experience {
			min-height: 34rem;
			padding-top: calc(var(--portfolio-nav-height) + var(--portfolio-layout-columns-gap) * 1.5);
		}

		.hero-topline {
			inset-block-start: calc(var(--portfolio-nav-height) + var(--portfolio-layout-columns-gap) * 1.5);
		}

		.brand-title {
			font-size: clamp(3.25rem, 15.5vw, 8rem);
			letter-spacing: -0.075em;
		}

		.story-panel--statement {
			inset-block-start: 29%;
		}

		.story-kicker,
		.story-statement {
			grid-column: 1 / -1;
		}

		.story-statement {
			max-width: 13ch;
			font-size: clamp(2.35rem, 10.5vw, 5rem);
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
			font-size: clamp(2.4rem, 9.5vw, 4.5rem);
		}

		.story-detail-copy {
			max-width: 28rem;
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

		:global(html:not([data-motion='always'])) .hero-topline,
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
