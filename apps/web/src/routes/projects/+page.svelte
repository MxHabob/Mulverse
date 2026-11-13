<script lang="ts">
	import ProjectsSection from '#lib/components/portfolio/projects-section.svelte';
</script>

<svelte:head>
	<title>Projects — Giats</title>
	<meta
		name="description"
		content="Explore selected front-end development and interactive design projects by Evangelos Giatsidis."
	/>
</svelte:head>

<div id="top" class="projects-page">
	<ProjectsSection allProjects />
</div>

<style>
	.projects-page {
		min-height: 100svh;
		padding-top: clamp(6rem, 12vh, 10rem);
		background: var(--portfolio-white);
	}
</style>
