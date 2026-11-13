<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let { project } = $derived(data);
</script>

<svelte:head>
	<title>{project.title} — Giats</title>
	<meta name="description" content={`A selected digital project by Evangelos Giatsidis — ${project.company}, ${project.date}.`} />
	<meta name="theme-color" content={project.primary} />
</svelte:head>

<div id="top" class="project-page" style={`--project-color: ${project.primary}; --project-accent: ${project.secondary}`}>
	<header class="project-hero">
		<a class="back-link" href="/projects">← All projects</a>
		<p class="eyebrow">{project.company} / {project.date}</p>
		<h1>{project.title}</h1>
		<div class="hero-image">
			<img src={project.image} alt={`${project.title} project preview`} />
			<span>SELECTED WORK — {project.date}</span>
		</div>
	</header>

	<section class="project-intro page-grid">
		<p class="eyebrow">THE PROJECT</p>
		<div>
			<h2>A digital experience made to stand out.</h2>
			{#each project.description as paragraph}
				<p class="description">{paragraph}</p>
			{/each}
		</div>
	</section>

	<section class="project-gallery" aria-label={`${project.title} project images`}>
		{#each project.images as image, index (image)}
			<figure class:wide={index % 3 === 0}>
				<img src={image} alt={`${project.title} — project detail ${index + 1}`} loading="lazy" />
				<figcaption>{project.title} — 0{index + 1}</figcaption>
			</figure>
		{/each}
	</section>

	<a class="next-project" href="/projects">
		<span class="eyebrow">WANT TO SEE MORE?</span>
		<span class="next-title">Discover all projects <span>↗</span></span>
	</a>
</div>

<style>
	.project-page {
		--project-color: var(--portfolio-ink);
		--project-accent: var(--portfolio-white);
		background: var(--portfolio-white);
		color: var(--portfolio-ink);
	}

	.project-hero {
		padding: clamp(7rem, 13vh, 11rem) var(--portfolio-gutter) 0;
	}

	.back-link,
	.eyebrow {
		font-size: 0.68rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.back-link {
		display: inline-block;
		margin-bottom: clamp(4rem, 8vw, 8rem);
	}

	.project-hero .eyebrow {
		margin-bottom: 1rem;
	}

	.project-hero h1 {
		margin-bottom: clamp(2rem, 4vw, 4rem);
		font-size: clamp(4rem, 13vw, 13rem);
		font-weight: 550;
		letter-spacing: -0.09em;
		line-height: 0.85;
	}

	.hero-image {
		position: relative;
		height: clamp(25rem, 70vw, 74rem);
		max-height: 86svh;
		overflow: hidden;
		border-radius: clamp(0.7rem, 1.5vw, 1.5rem);
		background: var(--project-color);
	}

	.hero-image img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.hero-image span {
		position: absolute;
		bottom: 1.25rem;
		left: 1.25rem;
		color: white;
		font-size: 0.65rem;
		letter-spacing: 0.1em;
	}

	.project-intro {
		padding: clamp(6rem, 11vw, 11rem) var(--portfolio-gutter);
	}

	.project-intro > .eyebrow {
		grid-column: 1 / 5;
	}

	.project-intro > div {
		grid-column: 7 / 15;
	}

	.project-intro h2 {
		margin-bottom: 2rem;
		font-size: clamp(2.6rem, 5vw, 5rem);
		font-weight: 550;
		letter-spacing: -0.07em;
		line-height: 1;
	}

	.description {
		max-width: 40rem;
		font-size: clamp(1rem, 1.3vw, 1.25rem);
		line-height: 1.5;
	}

	.description + .description {
		margin-top: 1rem;
	}

	.project-gallery {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(0.6rem, 1.5vw, 1.5rem);
		padding: 0 var(--portfolio-gutter);
	}

	.project-gallery figure {
		overflow: hidden;
		border-radius: clamp(0.5rem, 1vw, 1rem);
		background: var(--project-accent);
	}

	.project-gallery figure.wide {
		grid-column: 1 / -1;
	}

	.project-gallery img {
		width: 100%;
		max-height: 80svh;
		aspect-ratio: 1.4;
		object-fit: cover;
	}

	.project-gallery figure.wide img {
		aspect-ratio: 1.8;
	}

	.project-gallery figcaption {
		padding: 0.8rem;
		font-size: 0.65rem;
		letter-spacing: 0.08em;
	}

	.next-project {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		margin: clamp(5rem, 10vw, 10rem) var(--portfolio-gutter);
		border-top: 1px solid rgb(40 40 43 / 25%);
		padding-top: 1rem;
	}

	.next-title {
		display: flex;
		justify-content: space-between;
		font-size: clamp(2.5rem, 6vw, 6rem);
		letter-spacing: -0.07em;
	}

	@media (max-width: 811px) {
		.project-hero h1 {
			font-size: clamp(4rem, 17vw, 8rem);
		}

		.project-intro {
			gap: 1.5rem;
		}

		.project-intro > .eyebrow,
		.project-intro > div {
			grid-column: 1 / -1;
		}

		.project-gallery {
			grid-template-columns: 1fr;
		}

		.project-gallery figure.wide {
			grid-column: auto;
		}
	}
</style>
