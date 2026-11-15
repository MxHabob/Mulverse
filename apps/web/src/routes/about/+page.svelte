<script lang="ts">
	import SeoHead from '#lib/components/seo-head.svelte';
	import { mulverse } from '@mulverse/content/company';
	import { Link } from '@mulverse/ui';
	import { reveal } from '#lib/components/portfolio/motion.js';
	import TeamSection from '#lib/components/portfolio/team-section.svelte';
	import { m } from '#lib/paraglide/messages.js';
</script>

<SeoHead
	title={m.about_page_title({ company: mulverse.name })}
	description={m.about_description()}
	path="/about"
/>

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
			<Link class="company-link" variant="secondary" href={link.url} target="_blank" rel="noopener noreferrer">
				{link.name === 'Website' ? m.company_website_link() : link.name}
			</Link>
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
		font-size: var(--portfolio-type-label);
		letter-spacing: var(--portfolio-tracking-label);
		text-transform: uppercase;
	}

	.hero-copy h1 {
		margin: 0;
		font-size: var(--portfolio-type-hero);
		font-weight: var(--portfolio-weight-medium);
		letter-spacing: var(--portfolio-tracking-heading);
		line-height: var(--portfolio-leading-heading);
	}

	.overview {
		display: grid;
		grid-template-columns: repeat(var(--portfolio-layout-columns-count), minmax(0, 1fr));
		gap: var(--portfolio-layout-columns-gap);
		padding: calc(var(--portfolio-layout-columns-gap) * 4) var(--portfolio-layout-margin);
	}

	.overview-quote {
		grid-column: 5 / 16;
		font-size: var(--portfolio-type-heading);
		font-weight: var(--portfolio-weight-medium);
		letter-spacing: var(--portfolio-tracking-heading);
		line-height: var(--portfolio-leading-heading);
	}

	.overview-quote p,
	.story-copy p {
		margin: 0;
	}

	.story-label {
		grid-column: 5 / 8;
		margin: calc(var(--portfolio-layout-columns-gap) * 1.5) 0 0;
		font-size: var(--portfolio-type-body);
		font-style: italic;
		line-height: var(--portfolio-leading-copy);
	}

	.story-copy {
		grid-column: 8 / 16;
		margin-top: calc(var(--portfolio-layout-columns-gap) * 1.5);
		font-size: var(--portfolio-type-lead);
		font-weight: var(--portfolio-weight-medium);
		line-height: var(--portfolio-leading-copy);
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
		font-size: var(--portfolio-type-heading);
		letter-spacing: var(--portfolio-tracking-heading);
		line-height: var(--portfolio-leading-heading);
	}

	.company-links :global(.company-link) {
		color: inherit;
		font-size: var(--portfolio-type-lead);
		font-weight: inherit;
		text-decoration: none;
	}

	.company-links :global(.company-link:hover) {
		color: inherit;
		text-decoration: underline;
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
			font-size: var(--portfolio-type-hero);
			line-height: var(--portfolio-leading-heading);
		}

		.hero-copy p {
			font-size: var(--portfolio-type-label);
		}

		.overview {
			padding-top: calc(var(--portfolio-layout-columns-gap) * 4);
			row-gap: var(--portfolio-layout-columns-gap);
		}

		.overview-quote {
			grid-column: 1 / 7;
			font-size: var(--portfolio-type-heading);
			line-height: var(--portfolio-leading-heading);
		}

		.story-label {
			grid-column: 1 / 7;
			margin-top: var(--portfolio-layout-columns-gap);
			font-size: var(--portfolio-type-body);
		}

		.story-copy {
			grid-column: 1 / 7;
			margin-top: 0;
			font-size: var(--portfolio-type-lead);
		}

		.company-links h2 {
			font-size: var(--portfolio-type-heading);
		}

		.company-links :global(.company-link) {
			font-size: var(--portfolio-type-lead);
		}
	}
</style>
