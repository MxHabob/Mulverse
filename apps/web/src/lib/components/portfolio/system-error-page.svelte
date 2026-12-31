<script lang="ts">
import { onMount } from "svelte";
import { page } from "$app/state";
import { prefersReducedMotion } from "@mulverse/ui";
import CtaButton from "#lib/components/portfolio/cta-button.svelte";
import {
  createPortalScene,
  type PortalSceneController,
} from "#lib/components/portfolio/portal-scene.js";
import SeoHead from "#lib/components/seo-head.svelte";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  status: number;
};

let { status }: Props = $props();

let section: HTMLElement;
let canvasEl: HTMLCanvasElement;

const title = $derived(m.error_500_title());

function reloadPage(event: MouseEvent): void {
  event.preventDefault();
  window.location.reload();
}

onMount(() => {
  if (!section || !canvasEl || prefersReducedMotion()) return;

  let ctrl: PortalSceneController | null = null;
  try {
    ctrl = createPortalScene(canvasEl, section);
    ctrl.setProgress(0.28);
    const resize = () => {
      ctrl?.resize(window.innerWidth, window.innerHeight);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });
    return () => {
      window.removeEventListener("resize", resize);
      ctrl?.destroy();
    };
  } catch (error) {
    console.error(
      "[SystemErrorPage] Unable to initialize portal scene.",
      error,
    );
    return undefined;
  }
});
</script>

<SeoHead
	title={`${status} · ${title} — Mulverse`}
	description={title}
	path={page.url.pathname}
	noindex
/>

<section
	class="cinematic-error-shell"
	bind:this={section}
	aria-labelledby="system-error-title"
>
	<canvas class="cinematic-canvas" bind:this={canvasEl} aria-hidden="true"></canvas>

	<div class="cinematic-content layout-block layout-block-inner">
		<div class="cinematic-code" aria-hidden="true">{status}</div>
		<h1 id="system-error-title" class="cinematic-title">{title}</h1>

		<div class="cinematic-actions">
			<CtaButton
				href={page.url.pathname}
				label={m.error_try_again()}
				onclick={reloadPage}
			/>
			<CtaButton href="/" label={m.error_back_home()} tone="outline" />
		</div>
	</div>
</section>

<style>
	.cinematic-error-shell {
		position: relative;
		height: 100svh;
		min-height: 100svh;
		display: grid;
		place-items: center;
		overflow: hidden;
		background: #0a0808;
		color: #ffffff;
	}

	.cinematic-canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
		pointer-events: none;
	}

	.cinematic-content {
		position: relative;
		z-index: 2;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		text-align: center;
		gap: 0.75rem;
	}

	.cinematic-code {
		font-family: var(--font-mono);
		font-size: clamp(8rem, 26vw, 18rem);
		font-weight: var(--font-weight-bold);
		line-height: 0.85;
		letter-spacing: -0.04em;
		color: rgb(255 255 255 / 26%);
		user-select: none;
	}

	.cinematic-title {
		margin: 0;
		max-width: 28rem;
		font-size: clamp(1.35rem, 2.4vw, 2rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-display);
		line-height: 1.3;
		color: #ffffff;
	}

	:global(html[dir="rtl"]) .cinematic-title {
		letter-spacing: 0;
	}

	.cinematic-actions {
		margin-top: 1rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
	}

	.cinematic-actions :global(.btn-posnawr:not(.btn-posnawr-outline)) {
		background-color: #ffffff;
		color: #050507;
	}

	.cinematic-actions :global(.btn-posnawr.btn-posnawr-outline) {
		background-color: rgb(255 255 255 / 12%);
		color: #ffffff;
	}
</style>
