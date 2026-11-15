<script lang="ts">
	import SeoHead from '#lib/components/seo-head.svelte';
	import AboutSection from '#lib/components/portfolio/about-section.svelte';
	import HomeSection from '#lib/components/portfolio/home-section.svelte';
	import ProjectsSection from '#lib/components/portfolio/projects-section.svelte';
	import QuoteSection from '#lib/components/portfolio/quote-section.svelte';
	import { m } from '#lib/paraglide/messages.js';
</script>

<SeoHead
	title={m.site_title()}
	description={m.site_description()}
	path="/"
/>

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