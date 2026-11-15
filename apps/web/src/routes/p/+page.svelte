<script lang="ts">
	import SeoHead from '#lib/components/seo-head.svelte';
	import ProjectsSection from '#lib/components/portfolio/projects-section.svelte';
	import { mulverse } from '@mulverse/content/company';
	import { products } from '@mulverse/content/products';
	import { m } from '#lib/paraglide/messages.js';

	const productNames = products.map((product) => product.title).join(', ');
</script>

<SeoHead
	title={m.products_page_title({ company: mulverse.name })}
	description={m.products_page_description({ products: productNames })}
	path="/p"
/>

<div id="top" class="projects-page">
	<ProjectsSection allProjects />
</div>

<style>
	.projects-page {
		min-height: 100svh;
	}
</style>
