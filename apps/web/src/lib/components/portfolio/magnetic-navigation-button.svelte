<script lang="ts">
type Direction = "next" | "previous";
type Props = {
  container: HTMLElement | null;
  inlineDirection: -1 | 1;
  nextLabel: string;
  previousLabel: string;
  onNavigate: (direction: 1 | -1) => void;
};

let {
  container,
  inlineDirection,
  nextLabel,
  previousLabel,
  onNavigate,
}: Props = $props();
let button: HTMLButtonElement;
let visible = $state(false);
let direction = $state<Direction>("next");
let pointerOver = false;
let focused = false;
let animationFrame = 0;
let currentX = 0;
let currentY = 0;
let targetX = 0;
let targetY = 0;
let currentScale = 0.82;
let targetScale = 0.82;
let restingX = 0;
let restingY = 0;
let lastPointerX: number | null = null;
let lastPointerY: number | null = null;

function applyPosition(): void {
  button.style.left = `${currentX}px`;
  button.style.top = `${currentY}px`;
  button.style.transform = `translate(-50%, -50%) scale(${currentScale})`;
}

function animatePosition(): void {
  animationFrame = 0;
  const targetScaleAtRest = visible ? 1 : 0.82;
  targetScale += (targetScaleAtRest - targetScale) * 0.035;
  currentX += (targetX - currentX) * 0.18;
  currentY += (targetY - currentY) * 0.18;
  currentScale += (targetScale - currentScale) * 0.25;
  applyPosition();

  if (
    Math.abs(targetX - currentX) > 0.2 ||
    Math.abs(targetY - currentY) > 0.2 ||
    Math.abs(targetScale - currentScale) > 0.005
  ) {
    animationFrame = window.requestAnimationFrame(animatePosition);
  }
}

function schedulePosition(): void {
  if (!animationFrame)
    animationFrame = window.requestAnimationFrame(animatePosition);
}

function updatePointer(
  event: PointerEvent,
  stage: HTMLElement,
  directionSign: -1 | 1,
): void {
  if (event.pointerType === "touch") return;

  const bounds = stage.getBoundingClientRect();
  const pointerX = event.clientX - bounds.left;
  const pointerY = event.clientY - bounds.top;
  const radius = button.offsetWidth / 2 + 8;
  const edgeX = Math.min(radius, bounds.width / 2);
  const edgeY = Math.min(radius, bounds.height / 2);
  targetX = Math.min(Math.max(pointerX, edgeX), bounds.width - edgeX);
  targetY = Math.min(Math.max(pointerY, edgeY), bounds.height - edgeY);

  const atInlineEnd =
    directionSign === 1
      ? pointerX >= bounds.width / 2
      : pointerX < bounds.width / 2;
  direction = atInlineEnd ? "next" : "previous";
  pointerOver = true;
  visible = true;

  const movement =
    lastPointerX === null || lastPointerY === null
      ? 0
      : Math.hypot(pointerX - lastPointerX, pointerY - lastPointerY);
  targetScale = 1 + Math.min(movement / 70, 0.3);
  lastPointerX = pointerX;
  lastPointerY = pointerY;
  schedulePosition();
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    onNavigate(inlineDirection === 1 ? -1 : 1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    onNavigate(inlineDirection === 1 ? 1 : -1);
  }
}

$effect(() => {
  const stage = container;
  const directionSign = inlineDirection;
  if (!stage || !button) return;

  const setRestingPosition = (): void => {
    const bounds = stage.getBoundingClientRect();
    restingX = bounds.width * (directionSign === 1 ? 0.82 : 0.18);
    restingY = bounds.height * 0.68;
    targetX = restingX;
    targetY = restingY;
    if (!currentX && !currentY) {
      currentX = restingX;
      currentY = restingY;
      applyPosition();
    } else {
      schedulePosition();
    }
  };
  const handlePointerMove = (event: PointerEvent): void => {
    updatePointer(event, stage, directionSign);
  };
  const handlePointerLeave = (): void => {
    pointerOver = false;
    visible = focused;
    targetX = restingX;
    targetY = restingY;
    targetScale = visible ? 1 : 0.82;
    lastPointerX = null;
    lastPointerY = null;
    schedulePosition();
  };

  setRestingPosition();
  stage.addEventListener("pointerenter", handlePointerMove);
  stage.addEventListener("pointermove", handlePointerMove);
  stage.addEventListener("pointerleave", handlePointerLeave);
  window.addEventListener("resize", setRestingPosition, { passive: true });

  return () => {
    stage.removeEventListener("pointerenter", handlePointerMove);
    stage.removeEventListener("pointermove", handlePointerMove);
    stage.removeEventListener("pointerleave", handlePointerLeave);
    window.removeEventListener("resize", setRestingPosition);
    if (animationFrame) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }
  };
});

function handleFocus(): void {
  focused = true;
  visible = true;
  targetScale = 1.12;
  schedulePosition();
}

function handleBlur(): void {
  focused = false;
  visible = pointerOver;
  targetScale = visible ? 1 : 0.82;
  schedulePosition();
}
</script>

<button
	bind:this={button}
	class="magnetic-navigation-button"
	class:visible
	type="button"
	aria-label={direction === 'next' ? nextLabel : previousLabel}
	onfocus={handleFocus}
	onblur={handleBlur}
	onkeydown={handleKeydown}
	onclick={() => onNavigate(direction === 'next' ? 1 : -1)}
>
	<svg
		class:previous={direction === (inlineDirection === 1 ? 'previous' : 'next')}
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2.2"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		<path d="M5 12h14M13 6l6 6-6 6" />
	</svg>
</button>

<style>
	.magnetic-navigation-button {
		position: absolute;
		z-index: 5;
		top: 68%;
		left: 82%;
		display: grid;
		width: clamp(3.5rem, 5vw, 4.5rem);
		aspect-ratio: 1;
		place-items: center;
		border: 1px solid color-mix(in srgb, var(--foreground-inverse) 82%, transparent);
		border-radius: 50%;
		padding: 0;
		appearance: none;
		background: var(--foreground-inverse);
		color: var(--effect-fluid-background);
		box-shadow: 0 8px 24px color-mix(in srgb, #000 28%, transparent);
		cursor: pointer;
		opacity: 0;
		pointer-events: none;
		transition:
			opacity 180ms ease-out,
			box-shadow 220ms ease-out;
		will-change: left, top, transform;
	}

	:global(html[dir='rtl']) .magnetic-navigation-button {
		left: 18%;
	}

	.magnetic-navigation-button.visible,
	.magnetic-navigation-button:focus-visible {
		opacity: 1;
		pointer-events: auto;
	}

	.magnetic-navigation-button:hover {
		box-shadow: 0 12px 30px color-mix(in srgb, #000 34%, transparent);
	}

	.magnetic-navigation-button:active {
		box-shadow: 0 4px 12px color-mix(in srgb, #000 32%, transparent);
	}

	.magnetic-navigation-button:focus-visible {
		outline: 2px solid var(--foreground-inverse);
		outline-offset: 4px;
	}

	svg {
		width: 48%;
		height: 48%;
	}

	svg.previous {
		transform: scaleX(-1);
	}

	@media (max-width: 811px) and (hover: none) {
		.magnetic-navigation-button,
		.magnetic-navigation-button.visible {
			opacity: 0;
			pointer-events: none;
		}

		.magnetic-navigation-button:focus-visible {
			opacity: 1;
			pointer-events: auto;
		}
	}
</style>
