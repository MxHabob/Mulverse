<script lang="ts">
type Props = {
  categoryId: string;
  size?: number;
  className?: string;
};

let { categoryId, size = 16, className = "" }: Props = $props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 20 20"
	fill="none"
	stroke="currentColor"
	stroke-width="1.6"
	stroke-linecap="round"
	stroke-linejoin="round"
	class={`shrink-0 ${className}`}
	aria-hidden="true"
>
	{#if categoryId === "" || categoryId === "all"}
		<!-- Constellation Grid: all Mulverse access worlds -->
		<rect x="2.75" y="2.75" width="5.5" height="5.5" rx="1.25" />
		<rect x="11.75" y="2.75" width="5.5" height="5.5" rx="1.25" />
		<rect x="2.75" y="11.75" width="5.5" height="5.5" rx="1.25" />
		<path d="M14.5 11.5v6M11.5 14.5h6" />
	{:else if categoryId === "ai"}
		<!-- Neural Spark Prism -->
		<path d="M10 2.25 11.85 7.4 17 9.25 11.85 11.1 10 16.25 8.15 11.1 3 9.25 8.15 7.4Z" />
		<circle cx="15.5" cy="15.5" r="1.35" fill="currentColor" stroke="none" />
	{:else if categoryId === "api"}
		<!-- Developer Key & Terminal Node -->
		<path d="M7.25 6.25 3.5 10l3.75 3.75" />
		<path d="M12.75 6.25 16.5 10l-3.75 3.75" />
		<path d="M11 4.75 9 15.25" />
	{:else if categoryId === "entertainment"}
		<!-- Cinema Frame & Play Aperture -->
		<rect x="2.75" y="4" width="14.5" height="12" rx="2.5" />
		<path d="M8.5 7.75 13 10l-4.5 2.25Z" fill="currentColor" stroke="none" />
	{:else if categoryId === "music"}
		<!-- Harmonic Acoustic Waveforms -->
		<path d="M3.5 9.5v3" />
		<path d="M7 5.5v9" />
		<path d="M10.5 3.5v13" />
		<path d="M14 6.5v7" />
		<path d="M17.25 9v2.5" />
	{:else if categoryId === "design"}
		<!-- Vector Bezier Pen Nib & Anchor -->
		<path d="M10 3 15.75 11.5 10 17 4.25 11.5Z" />
		<path d="M10 3v6.5" />
		<circle cx="10" cy="10.75" r="1.25" fill="currentColor" stroke="none" />
	{:else if categoryId === "productivity"}
		<!-- Precision Layered Architecture -->
		<path d="M10 3 17 6.75 10 10.5 3 6.75Z" />
		<path d="M3 10.25 10 14l7-3.75" />
		<path d="M3 13.75 10 17.5l7-3.75" />
	{:else if categoryId === "learning"}
		<!-- Open Illuminated Codex -->
		<path d="M10 5.25c-1.85-1.2-4.35-1.5-6.75-.75v10.75c2.4-.75 4.9-.45 6.75.75" />
		<path d="M10 5.25c1.85-1.2 4.35-1.5 6.75-.75v10.75c-2.4-.75-4.9-.45-6.75.75" />
		<path d="M10 5.25V16" />
	{:else if categoryId === "security"}
		<!-- Perimeter Vault Shield -->
		<path d="M10 2.75 16.25 5.2v4.75c0 3.7-2.6 6.65-6.25 7.55-3.65-.9-6.25-3.85-6.25-7.55V5.2Z" />
		<circle cx="10" cy="9.25" r="1.35" />
		<path d="M10 10.6v2.15" />
	{:else}
		<circle cx="10" cy="10" r="6" />
	{/if}
</svg>
