<script lang="ts">
import { Button } from "@mulverse/ui";

type Props = {
  href: string;
  label: string;
  target?: boolean;
  tone?: "solid" | "outline";
  onclick?: (event: MouseEvent) => void;
};

let {
  href,
  label,
  target = false,
  tone = "solid",
  onclick,
}: Props = $props();

function updateHoverOrigin(event: PointerEvent): void {
  const button = event.currentTarget;
  if (!(button instanceof HTMLElement)) return;

  const bounds = button.getBoundingClientRect();
  button.style.setProperty("--hover-x", `${event.clientX - bounds.left}px`);
  button.style.setProperty("--hover-y", `${event.clientY - bounds.top}px`);
}
</script>

<Button
	class={`btn-posnawr ${tone === "outline" ? "btn-posnawr-outline" : ""}`}
	variant={tone === "outline" ? "outline" : "default"}
	size="lg"
	onpointerenter={updateHoverOrigin}
	{onclick}
	{href}
	target={target ? '_blank' : undefined}
	rel={target ? 'noopener noreferrer' : undefined}
	aria-label={label}
	data-sveltekit-reset={false}
>
	<span class="label-classic">{label}</span>
	<svg class="arrow-classic" viewBox="0 0 26 27" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
		<path d="M23.2338 12.28L14.7538 20.8V0.239998H11.3538V20.76L2.87375 12.28L0.59375 14.56L13.0738 27L25.5138 14.56L23.2338 12.28Z" />
	</svg>
	<span class="ball" aria-hidden="true"></span>
</Button>

<style>
	:global(.btn-posnawr) {
		--black: var(--background);
		--fillColor: var(--brand-primary);
		--layout-columns-gap: var(--layout-column-gap);
		position: relative;
		display: inline-flex;
		height: clamp(2.4rem, 2.7vw, 3rem);
		min-height: 2.4rem;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		gap: calc(var(--layout-columns-gap) / 2);
		padding: 0 clamp(1.1rem, 1.4vw, 1.65rem);
		border-radius: 999px;
		border: 1px solid var(--foreground);
		color: var(--background);
		background-color: var(--foreground);
		box-shadow:
			0 0.32vw 0.52vw rgb(0 0 0 / 6%),
			0 0.12vw 0.22vw rgb(0 0 0 / 4%);
		text-decoration: none;
	}

	:global(.btn-posnawr.btn-posnawr-outline) {
		--black: var(--foreground);
		border: 1px solid var(--border);
		color: var(--foreground);
		background-color: color-mix(in srgb, var(--canvas) 70%, transparent);
		box-shadow: none;
	}

	:global(.btn-posnawr:hover),
	:global(.btn-posnawr:focus-visible) {
		border-color: var(--brand-primary);
		background-color: var(--foreground);
		color: var(--brand-foreground);
	}

	:global(.btn-posnawr.btn-posnawr-outline:hover),
	:global(.btn-posnawr.btn-posnawr-outline:focus-visible) {
		border-color: var(--brand-primary);
		background-color: transparent;
		color: var(--brand-foreground);
	}

	:global(.btn-posnawr:focus-visible) {
		outline: 2px solid var(--ring);
		outline-offset: 3px;
	}

	:global(.btn-posnawr.btn-posnawr:hover .ball),
	:global(.btn-posnawr.btn-posnawr:focus-visible .ball) {
		z-index: 1;
		width: 26rem;
		height: 26rem;
	}

	:global(.btn-posnawr.btn-posnawr:hover .label-classic) {
		transform: translate3d(calc(var(--inline-direction) * -0.55rem), 0, 0);
		color: var(--brand-foreground);
	}

	:global(.btn-posnawr.btn-posnawr:hover .arrow-classic) {
		transform: translate3d(calc(var(--inline-direction) * -1.55rem), 0, 0)
			scaleX(var(--inline-direction)) rotate(-90deg);
		fill: var(--brand-foreground);
		stroke: var(--brand-foreground);
	}

	:global(.btn-posnawr .label-classic) {
		position: relative;
		z-index: 2;
		font-size: var(--text-label);
		font-weight: var(--font-weight-medium);
		line-height: 1;
		white-space: nowrap;
		transition:
			transform 0.55s cubic-bezier(0.4, 0, 0.1, 1),
			color 0.3s ease;
	}

	:global(.btn-posnawr .arrow-classic) {
		position: absolute;
		inset-inline-end: -0.9rem;
		z-index: 2;
		width: 0.65rem;
		height: 0.65rem;
		fill: var(--black);
		stroke: var(--black);
		transform: scaleX(var(--inline-direction)) rotate(-90deg);
		transition:
			transform 0.55s cubic-bezier(0.4, 0, 0.1, 1),
			fill 0.3s ease,
			stroke 0.3s ease;
	}

	:global(.btn-posnawr .ball) {
		position: absolute;
		z-index: 1;
		display: block;
		top: var(--hover-y, 50%);
		left: var(--hover-x, 50%);
		width: 0;
		height: 0;
		border-radius: 9999px;
		background-color: var(--fillColor);
		transform: translate(-50%, -50%);
		transition:
			width 0.7s cubic-bezier(0.16, 1, 0.3, 1),
			height 0.7s cubic-bezier(0.16, 1, 0.3, 1);
	}

	@media (max-width: 811px) {
		:global(.btn-posnawr) {
			height: 2.5rem;
			padding: 0 1.15rem;
		}

		:global(.btn-posnawr.btn-posnawr:hover .ball),
		:global(.btn-posnawr.btn-posnawr:focus-visible .ball) {
			width: 24rem;
			height: 24rem;
		}

		:global(.btn-posnawr.btn-posnawr:hover .label-classic) {
			transform: translate3d(calc(var(--inline-direction) * -0.45rem), 0, 0);
		}

		:global(.btn-posnawr.btn-posnawr:hover .arrow-classic) {
			transform: translate3d(calc(var(--inline-direction) * -1.35rem), 0, 0)
				scaleX(var(--inline-direction)) rotate(-90deg);
		}

		:global(.btn-posnawr .label-classic) {
			font-size: var(--text-label);
			font-weight: var(--font-weight-medium);
			line-height: 1;
		}

		:global(.btn-posnawr .arrow-classic) {
			width: 0.65rem;
			height: 0.65rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.btn-posnawr .ball) {
			transition-duration: 0.2s;
		}

		:global(.btn-posnawr:hover .label-classic) {
			transform: none;
		}

		:global(.btn-posnawr:hover .arrow-classic) {
			transform: scaleX(var(--inline-direction)) rotate(-90deg);
		}
	}
</style>
