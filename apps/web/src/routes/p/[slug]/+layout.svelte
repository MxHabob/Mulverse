<script lang="ts">
import type { Snippet } from "svelte";
import type { LayoutData } from "./$types";

let { data, children }: { data: LayoutData; children: Snippet } = $props();
</script>

<div
	class="product-route-scope"
	style={`--project-color: ${data.project.primary}; --project-brand-surface: ${data.project.secondary};`}
>
	{@render children()}
</div>

<style>
	.product-route-scope {
		display: contents;
	}
</style>
