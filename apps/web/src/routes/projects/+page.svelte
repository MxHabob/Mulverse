<script lang="ts">
	import ProjectsSection from '#lib/components/portfolio/projects-section.svelte';
	import { mulverse } from '@mulverse/content/company';
	import { products } from '@mulverse/content/products';
	import { m } from '#lib/paraglide/messages.js';

	const productNames = products.map((product) => product.title).join(', ');
</script>

<svelte:head>
	<title>{m.products_page_title({ company: mulverse.name })}</title>
	<meta
		name="description"
		content={m.products_page_description({ products: productNames })}
	/>
</svelte:head>

<div id="top" class="projects-page">
	<ProjectsSection allProjects />
</div>

<style>
	.projects-page {
		min-height: 100svh;
	}
</style>
