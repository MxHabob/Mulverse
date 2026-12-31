<script lang="ts">
import SeoHead from "#lib/components/seo-head.svelte";
import ProjectsSection from "#lib/components/portfolio/projects-section.svelte";
import { mulverse } from "@mulverse/content/company";
import { projects } from "@mulverse/content/projects";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";

const productNames = projects.map((product) => product.title).join(", ");
</script>

<SeoHead
	title={m.projects_page_title({ company: mulverse.name })}
	description={m.projects_page_description({ products: productNames })}
	path="/p"
	pageType="CollectionPage"
	breadcrumbs={[
		{ name: getLocale() === "ar" ? "الرئيسية" : "Home", path: "/" },
		{ name: m.nav_projects(), path: "/p" },
	]}
/>

<div id="top" class="projects-page">
	<ProjectsSection allProjects />
</div>

<style>
	.projects-page {
		min-height: 100svh;
	}
</style>
