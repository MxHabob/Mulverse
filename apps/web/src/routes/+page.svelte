<script lang="ts">
	import AboutSection from '#lib/components/portfolio/about-section.svelte';
	import ClientsSection from '#lib/components/portfolio/clients-section.svelte';
	import HomeSection from '#lib/components/portfolio/home-section.svelte';
	import ProjectsSection from '#lib/components/portfolio/projects-section.svelte';
	import QuoteSection from '#lib/components/portfolio/quote-section.svelte';
</script>

<svelte:head>
	<title>Giats — Frontend Developer Portfolio</title>
	<meta
		name="description"
		content="Evangelos Giatsidis is a front-end developer from Greece creating remarkable virtual experiences and immersive digital environments."
	/>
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
		background: var(--portfolio-white);
		color: var(--portfolio-ink);
	}
</style>