<script lang="ts">
import { Button } from "@mulverse/ui";

type Props = {
  href: string;
  label: string;
  target?: boolean;
};

let { href, label, target = false }: Props = $props();

function updateHoverOrigin(event: PointerEvent): void {
  const button = event.currentTarget;
  if (!(button instanceof HTMLElement)) return;

  const bounds = button.getBoundingClientRect();
  button.style.setProperty("--hover-x", `${event.clientX - bounds.left}px`);
  button.style.setProperty("--hover-y", `${event.clientY - bounds.top}px`);
}
</script>

<Button
	class="btn-posnawr"
	variant="default"
	size="lg"
	onpointerenter={updateHoverOrigin}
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
		--black: var(--brand-foreground);
		--fillColor: var(--brand-primary);
		--layout-columns-gap: var(--layout-column-gap);
		position: relative;
		display: flex;
		height: 2.5vw;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		gap: calc(var(--layout-columns-gap) / 2);
		padding: 0 1.25vw;
		border-radius: 9vw;
		border: 1px solid var(--brand-background);
		color: var(--brand-foreground);
		background-color: var(--brand-background);
		box-shadow:
			0 0.32vw 0.52vw #0000000a,
			0 0.12vw 0.22vw #0000000a;
		text-decoration: none;
	}

	:global(.btn-posnawr:hover),
	:global(.btn-posnawr:focus-visible) {
		border-color: var(--brand-primary);
		background-color: var(--brand-background);
		color: var(--brand-foreground);
	}

	:global(.btn-posnawr:focus-visible) {
		outline: 2px solid var(--ring);
		outline-offset: 3px;
	}

	:global(.btn-posnawr.btn-posnawr:hover .ball),
	:global(.btn-posnawr.btn-posnawr:focus-visible .ball) {
		z-index: 1;
		width: 25vw;
		height: 25vw;
	}

	:global(.btn-posnawr.btn-posnawr:hover .label-classic) {
		transform: translate3d(calc(var(--inline-direction) * var(--layout-columns-gap) * -0.4), 0, 0);
	}

	:global(.btn-posnawr.btn-posnawr:hover .arrow-classic) {
		transform: translate3d(calc(var(--inline-direction) * var(--layout-columns-gap) * -1.3), 0, 0)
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
		transition: all 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	:global(.btn-posnawr .arrow-classic) {
		position: absolute;
		inset-inline-end: calc(var(--layout-columns-gap) * -0.8);
		z-index: 2;
		width: 0.6vw;
		height: 0.6vw;
		fill: var(--black);
		stroke: var(--black);
		transform: scaleX(var(--inline-direction)) rotate(-90deg);
		transition: all 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	:global(.btn-posnawr .ball) {
		position: absolute;
		z-index: 1;
		display: block;
		top: var(--hover-y, 50%);
		left: var(--hover-x, 50%);
		width: 0;
		height: 0;
		border-radius: 40vw;
		background-color: var(--fillColor);
		transform: translate(-50%, -50%);
		transition:
			width 0.75s cubic-bezier(0.16, 1, 0.3, 1),
			height 0.75s cubic-bezier(0.16, 1, 0.3, 1);
	}

	@media (max-width: 811px) {
		:global(.btn-posnawr) {
			height: 9vw;
			padding: 0 4vw;
		}

		:global(.btn-posnawr.btn-posnawr:hover .ball),
		:global(.btn-posnawr.btn-posnawr:focus-visible .ball) {
			width: 80vw;
			height: 80vw;
		}

		:global(.btn-posnawr.btn-posnawr:hover .label-classic) {
			transform: translate3d(calc(var(--inline-direction) * var(--layout-columns-gap) * -0.3), 0, 0);
		}

		:global(.btn-posnawr.btn-posnawr:hover .arrow-classic) {
			transform: translate3d(calc(var(--inline-direction) * var(--layout-columns-gap) * -1.2), 0, 0)
				scaleX(var(--inline-direction)) rotate(-90deg);
		}

		:global(.btn-posnawr .label-classic) {
			font-size: var(--text-label);
			font-weight: var(--font-weight-medium);
			line-height: 1;
		}

			:global(.btn-posnawr .arrow-classic) {
			width: 2vw;
			height: 2vw;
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
