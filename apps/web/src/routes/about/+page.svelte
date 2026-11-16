<script lang="ts">
	import SeoHead from '#lib/components/seo-head.svelte';
	import { mulverse } from '@mulverse/content/company';
	import AboutScrollStory from '#lib/components/portfolio/about-scroll-story.svelte';
	import { m } from '#lib/paraglide/messages.js';
</script>

<SeoHead
	title={m.about_page_title({ company: mulverse.name })}
	description={m.about_description()}
	path="/about"
/>

<div id="top" class="about-page">
	<AboutScrollStory />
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
</style>
