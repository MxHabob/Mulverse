<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { gsap } from "#lib/motion/gsap.js";

const FOUNDATION_MARKS = [
  "/universe-marks/mark-00.svg",
  "/universe-marks/mark-01.svg",
  "/universe-marks/mark-02.svg",
  "/universe-marks/mark-03.svg",
  "/universe-marks/mark-04.svg",
];

const CARTOON_STICKERS = Array.from(
  { length: 13 },
  (_, index) =>
    `/stickers/sticker-${String(index + 1).padStart(2, "0")}.png`,
);

// Mix universe foundation logos and cartoon-world stickers as dimensional leaks
const FOUNDATION_LEAK_URLS: string[] = [];
for (let i = 0; i < CARTOON_STICKERS.length; i += 1) {
  const mark = FOUNDATION_MARKS[i % FOUNDATION_MARKS.length];
  const sticker = CARTOON_STICKERS[i];
  if (mark) FOUNDATION_LEAK_URLS.push(mark);
  if (sticker) FOUNDATION_LEAK_URLS.push(sticker);
}

let host: HTMLDivElement;

onMount(() => {
  if (!host || prefersReducedMotion() || FOUNDATION_LEAK_URLS.length === 0)
    return;

  const container = host.parentElement;
  if (!container) return;

  let lastX = 0;
  let lastY = 0;
  let prevX = 0;
  let prevY = 0;
  let hasMoved = false;
  let leakIndex = 0;

  const MAX_ACTIVE_LEAKS = 28;
  const SPAWN_DISTANCE_THRESHOLD = 48;

  const spawnLeak = (
    clientX: number,
    clientY: number,
    vx: number,
    vy: number,
    scaleFactor = 1,
  ): void => {
    const rect = host.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    if (host.childElementCount >= MAX_ACTIVE_LEAKS) {
      host.firstElementChild?.remove();
    }

    const src = FOUNDATION_LEAK_URLS[leakIndex % FOUNDATION_LEAK_URLS.length];
    leakIndex += 1;
    if (!src) return;

    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.draggable = false;
    img.decoding = "async";
    img.className = "foundation-leak";

    const baseRotation = (Math.random() - 0.5) * 34;
    const driftRotation = (Math.random() - 0.5) * 28;

    host.appendChild(img);

    gsap.set(img, {
      left: x,
      top: y,
      xPercent: -50,
      yPercent: -50,
      scale: 0.15,
      rotation: baseRotation,
      opacity: 0,
    });

    const tl = gsap.timeline({
      onComplete: () => {
        img.remove();
      },
    });

    tl.to(
      img,
      {
        scale: scaleFactor,
        opacity: 1,
        duration: 0.22,
        ease: "back.out(2.2)",
      },
      0,
    )
      .to(
        img,
        {
          x: vx,
          y: vy,
          rotation: baseRotation + driftRotation,
          duration: 0.72,
          ease: "power3.out",
        },
        0,
      )
      .to(
        img,
        {
          scale: 0,
          opacity: 0,
          duration: 0.34,
          ease: "power2.in",
        },
        0.52,
      );
  };

  const handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;

    const { clientX, clientY } = event;
    if (!hasMoved) {
      hasMoved = true;
      lastX = clientX;
      lastY = clientY;
      prevX = clientX;
      prevY = clientY;
      return;
    }

    const dx = clientX - prevX;
    const dy = clientY - prevY;
    prevX = clientX;
    prevY = clientY;

    const dist = Math.hypot(clientX - lastX, clientY - lastY);
    if (dist < SPAWN_DISTANCE_THRESHOLD) return;

    lastX = clientX;
    lastY = clientY;

    const moveLen = Math.max(1, Math.hypot(dx, dy));
    const speed = Math.min(165, Math.max(60, moveLen * 4.5));
    const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.55;

    spawnLeak(
      clientX,
      clientY,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed,
    );
  };

  const handlePointerDown = (event: PointerEvent): void => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("a, button")) return;

    for (let i = 0; i < 4; i += 1) {
      const angle = (Math.PI * 2 * i) / 4 + (Math.random() - 0.5) * 0.5;
      const speed = 75 + Math.random() * 85;
      spawnLeak(
        event.clientX,
        event.clientY,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        0.9 + Math.random() * 0.25,
      );
    }
  };

  container.addEventListener("pointermove", handlePointerMove, {
    passive: true,
  });
  container.addEventListener("pointerdown", handlePointerDown, {
    passive: true,
  });

  return () => {
    container.removeEventListener("pointermove", handlePointerMove);
    container.removeEventListener("pointerdown", handlePointerDown);
    host.replaceChildren();
  };
});
</script>

<div class="universe-foundation-leaks" bind:this={host} aria-hidden="true"></div>

<style>
	.universe-foundation-leaks {
		position: absolute;
		inset: 0;
		z-index: 3;
		overflow: hidden;
		pointer-events: none;
	}

	.universe-foundation-leaks :global(.foundation-leak) {
		position: absolute;
		width: clamp(5.5rem, 8.5vw, 9.5rem);
		height: clamp(5.5rem, 8.5vw, 9.5rem);
		object-fit: contain;
		pointer-events: none;
		user-select: none;
		will-change: transform, opacity;
	}
</style>
