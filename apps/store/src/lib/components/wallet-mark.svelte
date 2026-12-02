<script lang="ts">
type Props = {
  methodId: string;
  size?: number;
};

let { methodId, size = 36 }: Props = $props();
</script>

{#if methodId === "jeeb"}
	<span
		class="grid shrink-0 place-items-center rounded-xl border border-teal-500/30 bg-teal-500/12 text-teal-600 dark:text-teal-300"
		style={`width:${size}px;height:${size}px`}
		aria-hidden="true"
	>
		<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="size-4.5">
			<rect x="2.75" y="5.25" width="18.5" height="13.5" rx="3" />
			<path d="M2.75 9.75h18.5" />
			<circle cx="16.5" cy="14" r="1.25" fill="currentColor" stroke="none" />
		</svg>
	</span>
{:else if methodId === "jawali"}
	<span
		class="grid shrink-0 place-items-center rounded-xl border border-indigo-500/30 bg-indigo-500/12 text-indigo-600 dark:text-indigo-300"
		style={`width:${size}px;height:${size}px`}
		aria-hidden="true"
	>
		<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="size-4.5">
			<rect x="6.5" y="2.75" width="11" height="18.5" rx="2.5" />
			<path d="M10.5 17.75h3" />
			<path d="M10 8.75h4M10 11.75h2.5" />
		</svg>
	</span>
{:else}
	<span
		class="grid shrink-0 place-items-center rounded-xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface-subtle)] text-foreground"
		style={`width:${size}px;height:${size}px`}
		aria-hidden="true"
	>
		<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="size-4.5">
			<circle cx="12" cy="12" r="8.5" />
			<path d="M12 7.5v9M9 10.5h6" />
		</svg>
	</span>
{/if}
