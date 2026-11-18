<script lang="ts">
	import { onMount } from 'svelte';
	import { mulverse } from '@mulverse/content/company';
	import { gsap, ScrollTrigger } from '#lib/motion/gsap.js';
	import { m } from '#lib/paraglide/messages.js';
	import AboutHeroScene from './about-hero-scene.svelte';
	import TeamSection from './team-section.svelte';

	let teamActive = $state(false);
	let sceneProgress = $state(0);
	let experience: HTMLElement;
	let heroTitle: HTMLDivElement;
	let statementPanel: HTMLDivElement;
	let inlineBrand: HTMLSpanElement;
	let detailPanel: HTMLDivElement;
	let teamPanel: HTMLDivElement;
	let scrollCue: HTMLDivElement;

	onMount(() => {
		const matchMedia = gsap.matchMedia();
		let refreshFrame = 0;

		matchMedia.add('all', () => {
			const inlineDirection = document.documentElement.dir === 'rtl' ? -1 : 1;
			const mobileLayout = window.matchMedia('(max-width: 811px)').matches;
			const teamRevealAt = 1.18;
			const teamHoldStartsAt = 1.42;
			const teamHoldDuration = 0.6;
			const timelineEnd = teamHoldStartsAt + teamHoldDuration;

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
				if (
					!teamHeader ||
					!teamMemberLabel ||
					!teamName ||
					!teamRole ||
					!teamCopy
				) {
					throw new Error('About scroll story animation targets were not mounted.');
				}
				const teamTextTargets = [teamHeader, teamMemberLabel, teamName, teamRole, teamCopy];

				getBrandTransform();

				gsap.set(statementPanel, { xPercent: inlineDirection * 105, autoAlpha: 0 });
				gsap.set(detailPanel, { xPercent: inlineDirection * 105, autoAlpha: 0 });
				gsap.set(teamPanel, { autoAlpha: 0 });
				gsap.set(teamTextTargets, { xPercent: inlineDirection * 16, autoAlpha: 0 });
				gsap.set(inlineBrand, { autoAlpha: 0 });

				const timeline = gsap.timeline({
					defaults: { ease: 'none' },
					scrollTrigger: {
						id: 'about-scroll-story',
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
							teamActive = trigger.progress >= teamRevealAt / timelineEnd && trigger.progress < 1;
							sceneProgress = trigger.progress;
						}
					}
				});

				timeline
					.to(heroTitle, {
						x: () => getBrandTransform().x,
						y: () => getBrandTransform().y,
						scale: () => getBrandTransform().scale,
						duration: 0.12
					}, 0)
					.to(statementPanel, { xPercent: 0, autoAlpha: 1, duration: 0.14 }, 0)
					.to(inlineBrand, { autoAlpha: 1, duration: 0.01 }, 0.11)
					.to(heroTitle, { autoAlpha: 0, duration: 0.01 }, 0.12)
					.to(statementPanel, { xPercent: inlineDirection * -24, autoAlpha: 0, duration: 0.08 }, 0.57)
					.to(detailPanel, { xPercent: 0, autoAlpha: 1, duration: 0.14 }, 0.61)
					.to(detailPanel, { xPercent: inlineDirection * -24, autoAlpha: 0, duration: 0.08 }, teamRevealAt)
					.to(scrollCue, { autoAlpha: 0, duration: 0.025 }, 0.025)
					.to(teamPanel, { autoAlpha: 1, duration: 0.06 }, teamRevealAt)
					.to(teamTextTargets, { xPercent: 0, autoAlpha: 1, duration: 0.1, stagger: 0.02 }, 1.2)
					.to(teamPanel, { autoAlpha: 1, duration: 0.04 }, 1.38)
					.to(teamPanel, { autoAlpha: 1, duration: teamHoldDuration }, teamHoldStartsAt);
			}, experience);

			const refresh = (): void => {
				if (refreshFrame) window.cancelAnimationFrame(refreshFrame);
				refreshFrame = window.requestAnimationFrame(() => {
					refreshFrame = window.requestAnimationFrame(() => {
						ScrollTrigger.getById('about-scroll-story')?.refresh();
						ScrollTrigger.refresh();
					});
				});
			};

			refresh();
			void document.fonts.ready.then(refresh);
			window.addEventListener('resize', refresh, { passive: true });

			return () => {
				window.removeEventListener('resize', refresh);
				if (refreshFrame) window.cancelAnimationFrame(refreshFrame);
				ScrollTrigger.getById('about-scroll-story')?.kill();
				context.revert();
			};
		});

		return () => {
			ScrollTrigger.getById('about-scroll-story')?.kill();
			if (refreshFrame) window.cancelAnimationFrame(refreshFrame);
			matchMedia.revert();
		};
	});
</script>

<section
	class="about-experience"
	bind:this={experience}
	aria-labelledby="about-title"
>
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
		padding: calc(var(--nav-height) + var(--layout-column-gap) * 2)
			var(--layout-margin) calc(var(--layout-column-gap) * 1.5);
		background: var(--effect-fluid-background);
		color: var(--foreground-inverse);
	}

	.hero-scene-depth {
		position: absolute;
		z-index: 1;
		inset: 0;
		pointer-events: none;
		transform-origin: center;
	}

	.brand-title {
		position: absolute;
		z-index: 3;
		inset-block-end: clamp(5rem, 10vh, 8rem);
		inset-inline-start: var(--layout-margin);
		margin-inline-start: -0.055em;
		font-size: clamp(6rem, 19.5vw, 45rem);
		font-weight: var(--font-weight-semibold);
		letter-spacing: -0.085em;
		line-height: 0.76;
		text-transform: uppercase;
		white-space: nowrap;
		transform-origin: left top;
	}

	.story-panel {
		position: absolute;
		z-index: 3;
		inset-inline: var(--layout-margin);
		visibility: visible;
		opacity: 1;
	}

	.story-panel--statement {
		inset-block-start: 53%;
		display: grid;
		grid-template-columns: repeat(var(--layout-columns-count), minmax(0, 1fr));
		column-gap: var(--layout-column-gap);
	}

	.story-statement {
		grid-column: 1 / 14;
		max-width: 20ch;
		margin: 0;
		font-size: clamp(2rem, 4vw, 4.5rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-heading);
		line-height: 0.98;
		text-transform: uppercase;
		text-align: start;
	}

	.brand-inline {
		display: inline-block;
		font-weight: var(--font-weight-semibold);
		letter-spacing: -0.085em;
		white-space: nowrap;
	}

	.story-panel--detail {
		inset-block: 18% 14%;
		display: grid;
		grid-template-columns: repeat(var(--layout-columns-count), minmax(0, 1fr));
		align-content: space-between;
		column-gap: var(--layout-column-gap);
	}

	.story-detail-quote {
		grid-column: 2 / 11;
		max-width: 22ch;
		margin: 0;
		font-size: clamp(1.75rem, 3.8vw, 4.25rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-heading);
		line-height: 1.05;
	}

	.story-detail-copy {
		grid-column: 10 / -1;
		justify-self: end;
		max-width: 34rem;
		margin: 0;
		font-size: var(--text-lead);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-copy);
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

	:global(.story-team .team-section::before),
	:global(.story-team .team-section::after) {
		background: none;
	}

	:global(.story-team .team-visual) {
		display: none;
	}

	.scroll-cue {
		position: absolute;
		z-index: 5;
		inset-block-end: clamp(1.5rem, 4vh, 2.5rem);
		inset-inline-end: var(--layout-margin);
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

	:global(html[dir='rtl']) .about-experience .story-statement,
	:global(html[dir='rtl']) .about-experience .story-detail-quote {
		letter-spacing: 0;
	}

	:global(html[dir='rtl']) .about-experience .story-detail-copy {
		justify-self: start;
		text-align: start;
	}

	@media (max-width: 811px) {
		.about-experience {
			min-height: 34rem;
			padding-top: calc(var(--nav-height) + var(--layout-column-gap) * 1.5);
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
			row-gap: var(--layout-column-gap);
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
			gap: calc(var(--layout-column-gap) * 2);
			overflow: visible;
			padding-block: calc(var(--nav-height) + var(--layout-column-gap) * 2);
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
			margin-block: var(--layout-column-gap);
			font-size: clamp(3.25rem, 15.5vw, 8rem);
		}

		:global(html:not([data-motion='always'])) .story-panel--statement,
		:global(html:not([data-motion='always'])) .story-panel--detail {
			display: block;
		}

		:global(html:not([data-motion='always'])) .story-panel--detail {
			display: grid;
			gap: var(--layout-column-gap);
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

	}
</style>
