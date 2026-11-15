<script lang="ts">
	import AboutSection from '#lib/components/portfolio/about-section.svelte';
	import HomeSection from '#lib/components/portfolio/home-section.svelte';
	import ProjectsSection from '#lib/components/portfolio/projects-section.svelte';
	import QuoteSection from '#lib/components/portfolio/quote-section.svelte';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.site_title()}</title>
	<meta name="description" content={m.site_description()} />
</svelte:head>

<div id="top" class="portfolio-home">
	<HomeSection />
	<AboutSection />
	<QuoteSection />
	<ProjectsSection />
</div>

<style>
	.portfolio-home {
		background: transparent;
		color: var(--portfolio-ink);
	}
</style>