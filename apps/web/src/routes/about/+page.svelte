<script lang="ts">
	import SeoHead from '#lib/components/seo-head.svelte';
	import { mulverse } from '@mulverse/content/company';
	import AboutScrollStory from '#lib/components/portfolio/about-scroll-story.svelte';
	import AwardsSection from '#lib/components/portfolio/awards-section.svelte';
	import BrandsSection from '#lib/components/portfolio/brands-section.svelte';
	import { m } from '#lib/paraglide/messages.js';
</script>

<SeoHead
	title={m.about_page_title({ company: mulverse.name })}
	description={m.about_description()}
	path="/about"
/>

<div id="top" class="about-page">
	<AboutScrollStory />
	<BrandsSection />
	<AwardsSection />
</div>

<style>
	.about-page {
		background: transparent;
		color: var(--foreground-inverse);
	}

	.about-page :global(section) {
		background: transparent;
		box-shadow: none;
	}
</style>
