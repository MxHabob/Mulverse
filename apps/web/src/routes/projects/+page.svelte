<script lang="ts">
	import ProjectsSection from '#lib/components/portfolio/projects-section.svelte';
	import { mulverse } from '@mulverse/content/company';
	import { products } from '@mulverse/content/products';
</script>

<svelte:head>
	<title>Products — {mulverse.name}</title>
	<meta
		name="description"
		content={`Explore the products developed within Mulverse: ${products.map((product) => product.title).join(', ')}.`}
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
