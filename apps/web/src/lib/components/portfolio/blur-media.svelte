<script lang="ts">
import { onMount } from "svelte";
import { registerRouteAsset } from "#lib/motion/route-assets.js";

type Props = {
  type: "image" | "video";
  src: string;
  alt: string;
  loading?: "eager" | "lazy";
  fetchpriority?: "high" | "low" | "auto";
};

let {
  type,
  src,
  alt,
  loading = "lazy",
  fetchpriority = "auto",
}: Props = $props();

let imgEl: HTMLImageElement | undefined = $state();
let videoEl: HTMLVideoElement | undefined = $state();
let loaded = $state(false);
let resolveReady: (() => void) | undefined;

async function revealImage(): Promise<void> {
  if (!imgEl) return;
  try {
    if (typeof imgEl.decode === "function") {
      await imgEl.decode();
    }
  } catch {
    // Fallback to immediate reveal if decode rejects
  }
  loaded = true;
  resolveReady?.();
}

function revealVideo(): void {
  loaded = true;
  resolveReady?.();
}

onMount(() => {
  if (type === "image" && imgEl?.complete && imgEl.naturalWidth > 0) {
    loaded = true;
    return;
  }

  if (type === "video" && videoEl && videoEl.readyState >= 2) {
    loaded = true;
    return;
  }

  if (loading === "eager") {
    void registerRouteAsset(
      new Promise<void>((resolve) => {
        resolveReady = resolve;
      }),
    );
  }
});
</script>

<div class="blur-media">
	{#if !loaded}
		<div class="blur-media-backdrop" aria-hidden="true"></div>
	{/if}

	{#if type === 'video'}
		<video
			bind:this={videoEl}
			class="blur-media-el"
			class:is-loaded={loaded}
			autoplay
			loop
			muted
			playsinline
			preload={loading === 'eager' ? 'auto' : 'metadata'}
			aria-label={alt}
			onloadeddata={revealVideo}
			oncanplay={revealVideo}
			onerror={revealVideo}
		>
			<source {src} type="video/mp4" />
		</video>
	{:else}
		<img
			bind:this={imgEl}
			class="blur-media-el"
			class:is-loaded={loaded}
			{src}
			{alt}
			{loading}
			{fetchpriority}
			decoding="async"
			onload={revealImage}
			onerror={() => {
				loaded = true;
				resolveReady?.();
			}}
		/>
	{/if}
</div>

<style>
	.blur-media {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
	}

	.blur-media-backdrop {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			135deg,
			color-mix(in srgb, var(--foreground) 7%, transparent),
			color-mix(in srgb, var(--foreground) 3%, transparent),
			color-mix(in srgb, var(--foreground) 8%, transparent)
		);
		backdrop-filter: blur(22px);
		animation: blur-pulse 1.6s ease-in-out infinite;
		pointer-events: none;
	}

	.blur-media-el {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
		opacity: 0;
		filter: blur(20px);
		transform: scale(1.03);
		transition:
			opacity 0.5s cubic-bezier(0.22, 1, 0.36, 1),
			filter 0.5s cubic-bezier(0.22, 1, 0.36, 1),
			transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.blur-media-el.is-loaded {
		opacity: 1;
		filter: blur(0);
		transform: scale(1);
	}

	@keyframes blur-pulse {
		0%,
		100% {
			opacity: 0.65;
		}
		50% {
			opacity: 1;
		}
	}
</style>
