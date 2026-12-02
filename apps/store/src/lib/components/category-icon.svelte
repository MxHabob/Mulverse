<script lang="ts">
type Props = {
  categoryId: string;
  size?: number;
  class?: string;
};

let { categoryId, size = 18, class: className = "" }: Props = $props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	xmlns="http://www.w3.org/2000/svg"
	class={className}
	aria-hidden="true"
>
	{#if categoryId === "" || categoryId === "all"}
		<!-- All Realms: Sculpted 4-node Mulverse constellation grid -->
		<rect x="3" y="3" width="7.75" height="7.75" rx="2.4" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.75" />
		<rect x="3" y="13.25" width="7.75" height="7.75" rx="2.4" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.75" />
		<rect x="13.25" y="13.25" width="7.75" height="7.75" rx="2.4" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.75" />
		<path
			d="M17.125 2.75L18.45 5.8L21.5 7.125L18.45 8.45L17.125 11.5L15.8 8.45L12.75 7.125L15.8 5.8L17.125 2.75Z"
			fill="currentColor"
		/>
	{:else if categoryId === "ai"}
		<!-- AI: Expressive multi-facet neural spark cluster -->
		<path
			d="M10.5 2.5C10.95 6.85 13.65 9.55 18 10C13.65 10.45 10.95 13.15 10.5 17.5C10.05 13.15 7.35 10.45 3 10C7.35 9.55 10.05 6.85 10.5 2.5Z"
			fill="currentColor"
			fill-opacity="0.24"
			stroke="currentColor"
			stroke-width="1.75"
			stroke-linejoin="round"
		/>
		<path
			d="M18.2 14.2C18.45 16.05 19.55 17.15 21.4 17.4C19.55 17.65 18.45 18.75 18.2 20.6C17.95 18.75 16.85 17.65 15 17.4C16.85 17.15 17.95 16.05 18.2 14.2Z"
			fill="currentColor"
		/>
		<circle cx="17.8" cy="5.5" r="1.35" fill="currentColor" />
	{:else if categoryId === "api"}
		<!-- API Keys & Credits: Sculpted access key + terminal brackets -->
		<circle
			cx="8.25"
			cy="12"
			r="4.5"
			fill="currentColor"
			fill-opacity="0.22"
			stroke="currentColor"
			stroke-width="1.8"
		/>
		<circle cx="8.25" cy="12" r="1.45" fill="currentColor" />
		<path
			d="M12.75 12H21M18 12V15.25M20.75 12V14.25"
			stroke="currentColor"
			stroke-width="1.9"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
		<path
			d="M15.5 6.25L17.25 4.5M19.5 6.25L17.75 4.5"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
			opacity="0.65"
		/>
	{:else if categoryId === "entertainment"}
		<!-- Entertainment: Sculpted cinema display with bold play core -->
		<rect
			x="2.5"
			y="4.25"
			width="19"
			height="15.5"
			rx="3.75"
			fill="currentColor"
			fill-opacity="0.18"
			stroke="currentColor"
			stroke-width="1.75"
		/>
		<path
			d="M10.25 9.1C10.25 8.55 10.85 8.22 11.32 8.5L15.75 11.4C16.18 11.68 16.18 12.32 15.75 12.6L11.32 15.5C10.85 15.78 10.25 15.45 10.25 14.9V9.1Z"
			fill="currentColor"
		/>
	{:else if categoryId === "music"}
		<!-- Music: Sculpted studio headphones with plush duotone earcups -->
		<path
			d="M4 13.5V12A8 8 0 0 1 20 12V13.5"
			stroke="currentColor"
			stroke-width="1.85"
			stroke-linecap="round"
		/>
		<rect
			x="2.75"
			y="12.75"
			width="4.25"
			height="7.5"
			rx="2.1"
			fill="currentColor"
			fill-opacity="0.28"
			stroke="currentColor"
			stroke-width="1.75"
		/>
		<rect
			x="17"
			y="12.75"
			width="4.25"
			height="7.5"
			rx="2.1"
			fill="currentColor"
			fill-opacity="0.28"
			stroke="currentColor"
			stroke-width="1.75"
		/>
		<path
			d="M10 15.75V18.25M12 14.25V19.75M14 15.75V18.25"
			stroke="currentColor"
			stroke-width="1.7"
			stroke-linecap="round"
		/>
	{:else if categoryId === "design"}
		<!-- Design & Creativity: Sculpted designer pen nib with ink channel -->
		<path
			d="M12 2.75L19.25 10.5L16 17.75H8L4.75 10.5L12 2.75Z"
			fill="currentColor"
			fill-opacity="0.2"
			stroke="currentColor"
			stroke-width="1.75"
			stroke-linejoin="round"
		/>
		<path
			d="M12 2.75V10.75"
			stroke="currentColor"
			stroke-width="1.7"
			stroke-linecap="round"
		/>
		<circle cx="12" cy="12" r="1.7" fill="currentColor" />
		<rect
			x="7.25"
			y="17.75"
			width="9.5"
			height="3.25"
			rx="1.2"
			fill="currentColor"
		/>
	{:else if categoryId === "productivity"}
		<!-- Productivity: Sculpted layered isometric stack with energy accent -->
		<path
			d="M12 3.25L20.75 8L12 12.75L3.25 8L12 3.25Z"
			fill="currentColor"
			fill-opacity="0.26"
			stroke="currentColor"
			stroke-width="1.75"
			stroke-linejoin="round"
		/>
		<path
			d="M3.75 12.4L12 16.85L20.25 12.4"
			stroke="currentColor"
			stroke-width="1.8"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
		<path
			d="M3.75 16.4L12 20.85L20.25 16.4"
			stroke="currentColor"
			stroke-width="1.8"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
	{:else if categoryId === "learning"}
		<!-- Learning: Sculpted academic mortarboard cap with tassel -->
		<path
			d="M12 4L21.5 9L12 14L2.5 9L12 4Z"
			fill="currentColor"
			fill-opacity="0.24"
			stroke="currentColor"
			stroke-width="1.75"
			stroke-linejoin="round"
		/>
		<path
			d="M6.25 11.2V16.1C6.25 17.55 8.85 19.25 12 19.25C15.15 19.25 17.75 17.55 17.75 16.1V11.2"
			fill="currentColor"
			fill-opacity="0.14"
			stroke="currentColor"
			stroke-width="1.75"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
		<path
			d="M21.25 9.25V15.25"
			stroke="currentColor"
			stroke-width="1.75"
			stroke-linecap="round"
		/>
		<circle cx="21.25" cy="16" r="1.25" fill="currentColor" />
	{:else if categoryId === "security"}
		<!-- Security & Privacy: Sculpted vault shield with verified keyhole -->
		<path
			d="M12 2.75L19.5 5.8V11.4C19.5 16.15 16.35 19.85 12 21.45C7.65 19.85 4.5 16.15 4.5 11.4V5.8L12 2.75Z"
			fill="currentColor"
			fill-opacity="0.2"
			stroke="currentColor"
			stroke-width="1.75"
			stroke-linejoin="round"
		/>
		<circle cx="12" cy="10.75" r="2.1" fill="currentColor" />
		<path
			d="M12 12.5V15.5"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
		/>
	{:else}
		<circle cx="12" cy="12" r="5" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="1.75" />
	{/if}
</svg>
