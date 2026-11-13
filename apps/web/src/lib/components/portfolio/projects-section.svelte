<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import { featuredProjects, portfolioProjects } from './portfolio-data.js';
	import { reveal, revealWords } from './motion.js';

	type Props = {
		allProjects?: boolean;
	};

	let { allProjects = false }: Props = $props();
	let projects = $derived(allProjects ? portfolioProjects : featuredProjects);
	let root: HTMLElement;
	let canvasRefs = $state<HTMLDivElement[]>([]);

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);
		let context: gsap.Context | undefined;
		const setup = (): void => {
			context?.revert();
			context = gsap.context(() => {
				const height = window.innerHeight;
				canvasRefs.slice(0, -1).forEach((canvas, index) => {
					gsap.set(canvas, { yPercent: 0 });
					gsap.timeline({
						scrollTrigger: {
							id: `project-card-${index}`,
							trigger: root,
							scroller: document.getElementById('main-content') ?? undefined,
							start: `top+=${height * index}`,
							end: `+=${(canvasRefs.length - 1) * height}`,
							scrub: true,
							invalidateOnRefresh: true
						}
					}).to(canvas, { yPercent: 100, stagger: 1 });
				});
			}, root);
		};

		setup();
		window.addEventListener('resize', setup, { passive: true });
		return () => {
			window.removeEventListener('resize', setup);
			context?.revert();
		};
	});
</script>

<section class="projects-section">
	<div class="projects-heading page-grid">
		<p class="eyebrow">{allProjects ? 'THE WORK / 01—05' : 'A FEW RECENT FAVOURITES'}</p>
		<h2 use:revealWords>
			{#if allProjects}
				<span class="heading-word" data-word>All</span>
				<span class="heading-word" data-word>Projects</span>
			{:else}
				<span class="heading-word" data-word>Selected</span>
				<span class="heading-word" data-word>Projects</span>
			{/if}
		</h2>
		{#if !allProjects}
			<p class="heading-note" use:reveal>
				A selection of digital experiences, made with care.
			</p>
		{/if}
	</div>

	<div class="project-list" bind:this={root}>
		{#each projects as project, index (project.id)}
			<a
				class="project-card"
				href={`/projects/${project.id}`}
				aria-label={`Go ${project.title}`}
				style={`--project-color: ${project.primary}; --card-index: ${index}; --wrap-height: ${index === projects.length - 1 ? 200 : 200 + 100 * index}svh; --wrap-top: ${index === 0 ? 0 : -100}svh`}
			>
				<div class="project-wrap">
					<div class="project-container page-grid">
						<div class="project-details">
							<p>{project.date}</p>
							<h3>{project.title}</h3>
						</div>
						<div class="image-container">
							<img src={project.image} alt={project.title} loading={index === 0 ? 'eager' : 'lazy'} />
						</div>
					</div>
				</div>
				<div class="project-canvas" bind:this={canvasRefs[index]}>
					<img src={project.image} alt="" loading={index === 0 ? 'eager' : 'lazy'} />
				</div>
			</a>
		{/each}
	</div>

	{#if !allProjects}
		<div class="button-container">
			<a class="all-projects" href="/projects">All Projects <span>↗</span></a>
		</div>
	{/if}
</section>

<style>
	.projects-section {
		position: relative;
		padding: 0;
		box-shadow:
			inset 0 0 0 0 var(--portfolio-white),
			inset calc(var(--portfolio-layout-margin) * -1.0065) 0 0 0 var(--portfolio-white),
			inset 0 0 0 0 var(--portfolio-white),
			inset calc(var(--portfolio-layout-margin) * 1.0065) 0 0 0 var(--portfolio-white);
	}

	.projects-heading {
		align-items: end;
		margin: 0 var(--portfolio-gutter) clamp(2rem, 4vw, 4rem);
	}

	.eyebrow {
		grid-column: 1 / 5;
		font-size: 0.68rem;
		letter-spacing: 0.12em;
	}

	.projects-heading h2 {
		display: flex;
		grid-column: 5 / 12;
		gap: 0.2em;
		overflow: hidden;
		font-size: clamp(2.7rem, 6.7vw, 6.8rem);
		font-weight: 550;
		letter-spacing: -0.075em;
		line-height: 1;
	}

	.heading-word {
		display: inline-block;
	}

	.heading-note {
		grid-column: 13 / 17;
		max-width: 14rem;
		font-size: 0.85rem;
		line-height: 1.4;
	}

	.project-list {
		position: relative;
		width: 100%;
		contain: paint;
	}

	.project-card {
		position: relative;
		display: block;
		width: 100%;
		height: 100svh;
		overflow: hidden;
		background: var(--project-color);
	}

	.project-wrap {
		position: absolute;
		z-index: 1;
		top: var(--wrap-top);
		right: 0;
		left: 0;
		width: 100%;
		height: var(--wrap-height);
		pointer-events: none;
	}

	.project-container {
		position: sticky;
		top: 0;
		width: 100%;
		height: 100svh;
		align-items: center;
		transform: translateZ(0);
	}

	.project-details {
		display: flex;
		grid-column: 2 / 9;
		flex-direction: column;
		gap: var(--portfolio-gutter);
	}

	.project-details p,
	.project-details h3 {
		margin: 0;
		color: var(--portfolio-white);
		text-shadow: 0 1px 5px rgb(0 0 0 / 25%);
		transition: color 600ms cubic-bezier(0.4, 0, 0.1, 1);
	}

	.project-details p {
		font-size: 0.75rem;
	}

	.project-details h3 {
		font-size: clamp(2.5rem, 3.8vw, 4rem);
		font-weight: 550;
		letter-spacing: -0.06em;
	}

	.image-container {
		position: relative;
		grid-column: 9 / 17;
		width: 100%;
		aspect-ratio: 1920 / 900;
		overflow: hidden;
		border-radius: clamp(0.6rem, 1.2vw, 1.25rem);
	}

	.image-container img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.project-canvas {
		position: absolute;
		inset: 0;
		will-change: transform;
		opacity: 0.4;
		transition: opacity 600ms cubic-bezier(0.4, 0, 0.1, 1);
	}

	.project-canvas img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.project-card:hover .project-canvas {
		opacity: 0.85;
	}

	.project-card:hover .project-details p,
	.project-card:hover .project-details h3 {
		color: var(--portfolio-ink);
		text-shadow: 0.1vw 0.1vw 0.1vw var(--portfolio-white);
	}

	.button-container {
		display: flex;
		justify-content: center;
		background: var(--portfolio-white);
		padding: clamp(3rem, 7vw, 7rem) 0 clamp(1.5rem, 3vw, 3rem);
	}

	.all-projects {
		display: inline-flex;
		align-items: center;
		gap: 2rem;
		border: 1px solid var(--portfolio-ink);
		border-radius: 100px;
		padding: 0.9rem 1.5rem;
		font-size: 0.76rem;
		font-weight: 600;
		text-transform: uppercase;
		transition:
			color 250ms ease,
			background-color 250ms ease;
	}

	.all-projects:hover {
		background: var(--portfolio-ink);
		color: var(--portfolio-white);
	}

	@media (max-width: 811px) {
		.projects-heading {
			gap: 1rem;
		}

		.eyebrow,
		.projects-heading h2 {
			grid-column: 1 / -1;
		}

		.projects-heading h2 {
			font-size: clamp(2.8rem, 9.4vw, 4.5rem);
		}

		.project-card {
			height: 50svh;
		}

		.project-wrap {
			height: var(--wrap-height);
			top: var(--wrap-top);
		}

		.project-container {
			height: 50svh;
			align-items: center;
		}

		.project-details {
			position: absolute;
			z-index: 2;
			inset: auto 0 2rem;
			grid-column: 1 / -1;
			align-items: center;
			gap: 0.5rem;
			text-shadow: 0 1px 5px rgb(0 0 0 / 40%);
		}

		.project-details h3 {
			font-size: clamp(1.8rem, 7vw, 3.5rem);
		}

		.image-container {
			position: absolute;
			top: 50%;
			left: 50%;
			width: 83%;
			transform: translate(-50%, -50%);
		}

		.projects-heading .heading-note {
			grid-column: 1 / -1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.project-canvas,
		.project-details p,
		.project-details h3 {
			transition: none;
		}
	}
</style>
