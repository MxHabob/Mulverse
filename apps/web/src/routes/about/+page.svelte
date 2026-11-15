<script lang="ts">
	import { mulverse } from '@mulverse/content/company';
	import { reveal } from '#lib/components/portfolio/motion.js';
	import TeamSection from '#lib/components/portfolio/team-section.svelte';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.about_page_title({ company: mulverse.name })}</title>
	<meta name="description" content={m.site_description()} />
</svelte:head>

<div id="top" class="about-page">
	<section class="about-hero">
		<div class="hero-copy">
			<p>{m.company_category()}</p>
			<h1>{m.about_title_line_one()} {m.about_title_line_two()}</h1>
		</div>
	</section>

	<section class="overview">
		<div class="overview-quote" use:reveal>
			<p>{m.about_quote()}</p>
		</div>
		<p class="story-label" use:reveal><span>{m.company_vision()}</span></p>
		<div class="story-copy" use:reveal>
			<p>{m.about_description()}</p>
		</div>
	</section>

	<TeamSection />

	<section class="company-links">
		<h2>{m.about_find_us()}</h2>
		{#each mulverse.socialLinks as link (link.name)}
			<a href={link.url} target="_blank" rel="noopener noreferrer">
				{link.name === 'Website' ? m.company_website_link() : link.name}
			</a>
		{/each}
	</section>
</div>

<style>
	.about-page {
		background: transparent;
		color: var(--portfolio-white);
	}

	.about-page :global(section) {
		background: transparent;
		box-shadow: none;
	}

	.about-hero {
		position: relative;
		display: flex;
		width: 100%;
		height: 100svh;
		align-items: flex-end;
		overflow: hidden;
		padding: 0 var(--portfolio-layout-margin) 20svh;
	}

	.hero-copy {
		position: relative;
		z-index: 1;
		width: min(70%, 70rem);
		color: var(--portfolio-white);
	}

	.hero-copy p {
		margin: 0 0 var(--portfolio-layout-columns-gap);
		font-size: 1.15vw;
		text-transform: uppercase;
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
		padding: calc(var(--portfolio-layout-columns-gap) * 4) var(--portfolio-layout-margin);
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
		margin: calc(var(--portfolio-layout-columns-gap) * 1.5) 0 0;
		font-size: 1.15vw;
		font-style: italic;
		line-height: 1.4;
	}

	.story-copy {
		grid-column: 8 / 16;
		margin-top: calc(var(--portfolio-layout-columns-gap) * 1.5);
		font-size: 1.5vw;
		font-weight: 550;
		line-height: 1.4;
	}

	.company-links {
		display: flex;
		flex-wrap: wrap;
		gap: var(--portfolio-layout-columns-gap);
		padding: 0 var(--portfolio-layout-margin) calc(var(--portfolio-layout-columns-gap) * 4);
	}

	.company-links h2 {
		width: 100%;
		margin: 0;
		font-size: 3.8vw;
	}

	.company-links a {
		font-size: 1.5vw;
	}

	@media (max-width: 811px) {
		.about-hero {
			height: 93svh;
			padding: 0 var(--portfolio-layout-margin) 20svh;
		}

		.hero-copy {
			width: 100%;
		}

		.hero-copy h1 {
			font-size: 7.6vw;
			line-height: 1.2;
		}

		.hero-copy p {
			font-size: 3.1vw;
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

		.company-links h2 {
			font-size: 7vw;
		}

		.company-links a {
			font-size: 3.4vw;
		}
	}
</style>
