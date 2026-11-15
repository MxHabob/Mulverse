<script lang="ts">
	import AboutSection from '#lib/components/portfolio/about-section.svelte';
	import ClientsSection from '#lib/components/portfolio/clients-section.svelte';
	import HomeSection from '#lib/components/portfolio/home-section.svelte';
	import ProjectsSection from '#lib/components/portfolio/projects-section.svelte';
	import QuoteSection from '#lib/components/portfolio/quote-section.svelte';
	import { mulverse } from '@mulverse/content/company';
</script>

<svelte:head>
	<title>{mulverse.name} — {mulverse.tagline}</title>
	<meta name="description" content={mulverse.description} />
</svelte:head>

<div id="top" class="portfolio-home">
	<HomeSection />
	<AboutSection />
	<ClientsSection />
	<QuoteSection />
	<ProjectsSection />
</div>

<style>
	.portfolio-home {
		background: transparent;
		color: var(--portfolio-ink);
	}
</style>