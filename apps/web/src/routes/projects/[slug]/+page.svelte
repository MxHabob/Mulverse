<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import CtaButton from '#lib/components/portfolio/cta-button.svelte';
	import { portfolioProjects } from '#lib/components/portfolio/portfolio-data.js';
	import type { PageProps } from './$types';

	type ProjectMedia = {
		src: string;
		type: 'image' | 'video';
		size?: 'small' | 'big';
		side?: 'left' | 'right';
	};

	const project3Media: ProjectMedia[] = [
		{ src: '/portfolio/project3/video.mp4', type: 'video' },
		{ src: '/portfolio/project3/7.webp', type: 'image', size: 'small', side: 'left' },
		{ src: '/portfolio/project3/6.webp', type: 'image', size: 'small', side: 'right' },
		{ src: '/portfolio/project3/video2.mp4', type: 'video' },
		{ src: '/portfolio/project3/1.webp', type: 'image', size: 'big' },
		{ src: '/portfolio/project3/5.webp', type: 'image', size: 'small', side: 'left' },
		{ src: '/portfolio/project3/8.webp', type: 'image', size: 'small', side: 'right' },
		{ src: '/portfolio/project3/2.webp', type: 'image', size: 'big' },
		{ src: '/portfolio/project3/3.webp', type: 'image', size: 'big' }
	];
	const project3Highlights = /(Frederick|high-quality|renowned|vast selection of fabrics|elegance)/gi;

	let { data }: PageProps = $props();
	let { project } = $derived(data);
	let nextProject = $derived(
		portfolioProjects[(portfolioProjects.findIndex((item) => item.id === project.id) + 1) % portfolioProjects.length]
	);
	let projectMedia = $derived(
		project.id === 'project3'
			? project3Media
			: project.images.map((src): ProjectMedia => ({ src, type: 'image', size: 'big' }))
	);
	let leftContainer: HTMLDivElement;
	let rightContainer: HTMLDivElement;

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);
		const media = window.matchMedia('(max-width: 811px)');
		const main = document.querySelector<HTMLElement>('#main-content');
		let context: gsap.Context | undefined;
		let readyObserver: MutationObserver | undefined;
		let disposed = false;

		const setupPin = (): void => {
			context?.revert();
			if (disposed || media.matches || !leftContainer || !rightContainer) return;

			context = gsap.context(() => {
				ScrollTrigger.create({
					trigger: rightContainer,
					start: 'top top',
					end: 'bottom bottom',
					pin: leftContainer,
					scrub: true,
					pinSpacing: false,
					invalidateOnRefresh: true,
					scroller: document.querySelector('main') ?? undefined
				});
			});
			ScrollTrigger.refresh();
		};

		const setupWhenReady = (): void => {
			if (disposed || main?.dataset.projectsReady !== 'true') return;
			readyObserver?.disconnect();
			setupPin();
		};

		if (main?.dataset.projectsReady === 'true') {
			setupWhenReady();
		} else if (main) {
			readyObserver = new MutationObserver(setupWhenReady);
			readyObserver.observe(main, {
				attributes: true,
				attributeFilter: ['data-projects-ready']
			});
		}
		media.addEventListener('change', setupWhenReady);

		return () => {
			disposed = true;
			media.removeEventListener('change', setupWhenReady);
			readyObserver?.disconnect();
			context?.revert();
		};
	});
</script>

<svelte:head>
	<title>{project.title} — Giats</title>
	<meta
		name="description"
		content={`A selected digital project by Evangelos Giatsidis — ${project.company}, ${project.date}.`}
	/>
	<meta name="theme-color" content={project.primary} />
</svelte:head>

<div
	id="top"
	class="project-page"
	style={`--project-color: ${project.primary}; --project-surface: ${project.secondary}`}
>
	<section class="project-layout layout-grid-inner">
		<div class="details-column" bind:this={leftContainer}>
			<div class="project-details">
				<h1 class="project-title">{project.title}</h1>
				<p class="project-date">({project.date})</p>
				<div class="project-description">
					{#each project.description as paragraph}
						<p>
							{#each paragraph.split(project3Highlights) as segment, segmentIndex}
								{#if project.id === 'project3' && segmentIndex % 2 === 1}
									<mark>{segment}</mark>
								{:else}
									{segment}
								{/if}
							{/each}
						</p>
					{/each}
					{#if project.liveLink}
						<div class="button-container">
							<CtaButton href={project.liveLink} label="VISIT LIVE SITE" target />
						</div>
					{/if}
				</div>
			</div>
		</div>

		<div class="gallery-column" bind:this={rightContainer}>
			<div class="project-images layout-grid-inner" aria-label={`${project.title} project images`}>
				{#each projectMedia as item, index (item.src)}
					{#if item.type === 'video'}
						<div class="media video-media">
							<video autoplay loop muted playsinline aria-label={`${project.title} project video ${index + 1}`}>
								<source src={item.src} type="video/mp4" />
							</video>
						</div>
					{:else}
						<div
							class={`media image-media ${item.size === 'small' ? `small-media ${item.side}-media` : 'big-media'}`}
						>
							<img src={item.src} alt={`${project.title} project image ${index + 1}`} loading="lazy" />
						</div>
					{/if}
				{/each}
			</div>
		</div>
	</section>

	<section class="next-title layout-block-inner">
		<h2>Next Project</h2>
	</section>
	<section class="next-project layout-block-inner">
		<a class="next-card" href={`/projects/${nextProject.id}`} aria-label={`Go ${nextProject.title}`}>
			<div class="next-details">
				<p>({nextProject.date})</p>
				<h3>{nextProject.title}</h3>
			</div>
			<img src={nextProject.image} alt={nextProject.title} loading="lazy" />
		</a>
	</section>
</div>

<style>
	.project-page {
		--project-color: var(--portfolio-ink);
		--project-surface: var(--portfolio-white);
		color: var(--portfolio-ink);
		background-color: var(--project-surface);
	}

	.project-page section {
		background-color: var(--project-surface);
		box-shadow: none;
	}

	.project-layout {
		position: relative;
		padding-top: 0;
		padding-bottom: 0;
	}

	.details-column {
		grid-column: 1 / 7;
		height: 100svh;
		background: var(--project-surface);
		box-shadow:
			0 0 0 var(--portfolio-layout-columns-gap) var(--project-surface),
			0 calc(var(--portfolio-layout-columns-gap) * 10) 0 0 var(--project-surface);
	}

	.project-details {
		display: flex;
		height: 100svh;
		flex-direction: column;
		padding-top: calc(var(--portfolio-layout-columns-gap) * 4);
		background: var(--project-surface);
		box-shadow: 0 0 0 var(--portfolio-layout-columns-gap) var(--project-surface);
	}

	.project-title,
	.project-date,
	.project-description p,
	.next-details p,
	.next-details h3 {
		margin: 0;
		font-weight: 550;
	}

	.project-title {
		font-size: 3.8vw;
		line-height: 1.3;
	}

	.project-date {
		font-size: 2.3vw;
		font-style: italic;
		font-weight: 450;
		line-height: 1.3;
	}

	.project-description {
		display: flex;
		width: 100%;
		height: 100%;
		flex-direction: column;
		gap: var(--portfolio-layout-columns-gap);
		padding-top: calc(var(--portfolio-layout-columns-gap) * 0.5);
		padding-bottom: var(--portfolio-layout-columns-gap);
	}

	.project-description p {
		font-size: 1.15vw;
		line-height: 1.4;
	}

	.project-description mark {
		background: rgb(255 212 0 / 28%);
		color: inherit;
	}

	.button-container {
		width: max-content;
	}

	.gallery-column {
		grid-column: 7 / 17;
	}

	.project-images {
		position: relative;
		padding-top: calc(var(--portfolio-layout-columns-gap) * 6);
		border-radius: var(--portfolio-layout-columns-gap);
		background: transparent;
		box-shadow:
			inset 0 calc(var(--portfolio-layout-columns-gap) * 4.2) 0 0 var(--project-surface),
			0 0 0 calc(var(--portfolio-layout-columns-gap) * 1.2) var(--project-surface);
	}

	.media {
		position: relative;
		grid-column: 1 / 17;
		overflow: hidden;
	}

	.video-media video {
		display: block;
		width: 100%;
		height: auto;
		border-radius: calc(var(--portfolio-layout-columns-gap) * 0.5);
	}

	.image-media {
		border-radius: calc(var(--portfolio-layout-columns-gap) * 0.5);
	}

	.image-media img {
		display: block;
		width: 100%;
		height: 100%;
		border-radius: inherit;
		object-fit: fill;
	}

	.small-media {
		grid-column: 1 / 9;
		aspect-ratio: 243 / 491;
	}

	.small-media.right-media {
		grid-column: 9 / 17;
	}

	.big-media {
		aspect-ratio: 190 / 101;
	}

	.next-title {
		position: relative;
		width: 100%;
		padding-top: calc(var(--portfolio-layout-columns-gap) * 4);
		padding-bottom: var(--portfolio-layout-columns-gap);
		background: var(--project-surface);
	}

	.next-title h2 {
		width: max-content;
		margin: 0;
		font-size: 6.7vw;
		font-weight: 550;
		line-height: 1.2;
	}

	.next-project {
		position: relative;
		padding-top: 0;
		padding-bottom: 0;
	}

	.next-card {
		position: relative;
		display: grid;
		min-height: 100svh;
		grid-template-columns: repeat(16, minmax(0, 1fr));
		align-items: center;
		overflow: hidden;
		border-radius: var(--portfolio-layout-columns-gap);
		background: var(--project-color);
		box-shadow: 0 0 0 var(--portfolio-layout-columns-gap) var(--project-surface);
	}

	.next-details {
		position: relative;
		z-index: 1;
		display: flex;
		grid-column: 2 / 9;
		flex-direction: column;
		gap: var(--portfolio-layout-columns-gap);
		color: var(--portfolio-white);
	}

	.next-details p {
		font-size: 1.5vw;
	}

	.next-details h3 {
		font-size: 3.8vw;
		line-height: 1.3;
	}

	.next-card > img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0.4;
		transition: opacity 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	.next-card:hover > img {
		opacity: 0.85;
	}

	@media (max-width: 811px) {
		.project-layout {
			row-gap: var(--portfolio-layout-columns-gap);
		}

		.details-column {
			height: auto;
			grid-column: 1 / -1;
			box-shadow: 0 0 0 var(--portfolio-layout-columns-gap) var(--project-surface);
		}

		.project-details {
			height: auto;
			padding-top: calc(var(--portfolio-layout-columns-gap) * 4);
		}

		.project-title {
			font-size: 7vw;
		}

		.project-date {
			font-size: 5.9vw;
		}

		.project-description {
			gap: var(--portfolio-layout-columns-gap);
			padding-bottom: calc(var(--portfolio-layout-columns-gap) * 2);
		}

		.project-description p {
			font-size: 3.1vw;
		}

		.gallery-column {
			grid-column: 1 / -1;
		}

		.project-images {
			padding-top: calc(var(--portfolio-layout-columns-gap) * 2);
			padding-inline: 0;
			border-radius: calc(var(--portfolio-layout-columns-gap) * 0.5);
			box-shadow:
				0 calc(var(--portfolio-layout-columns-gap) * 3) 0 0 var(--project-surface),
				0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.5) var(--project-surface);
		}

		.small-media {
			grid-column: 1 / 4;
		}

		.small-media.right-media {
			grid-column: 4 / 7;
		}

		.next-title h2 {
			font-size: 9.4vw;
		}

		.next-card {
			min-height: 50svh;
			border-radius: calc(var(--portfolio-layout-columns-gap) * 0.5);
		}

		.next-details {
			grid-column: 1 / -1;
			align-self: end;
			padding: var(--portfolio-layout-columns-gap);
		}

		.next-details p {
			font-size: 3.4vw;
		}

		.next-details h3 {
			font-size: 7vw;
		}
	}
</style>
