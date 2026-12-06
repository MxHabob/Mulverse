<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";

const names = [
  "threejs",
  "bug",
  "docker",
  "git",
  "gsap",
  "nodejs",
  "npm",
  "react",
  "typescript",
  "vscode",
];

type Sprite = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  rotationSpeed: number;
  image: HTMLImageElement;
  slicedImage: HTMLImageElement;
  sliced: boolean;
  slicedAt: number;
};

let host: HTMLDivElement;
let canvas: HTMLCanvasElement;
let sprites: Sprite[] = [];
let width = 0;
let height = 0;

onMount(() => {
  if (prefersReducedMotion()) return;

  const context = canvas.getContext("2d");
  if (!context) {
    console.error("[FruitNinja] Canvas 2D is unavailable.");
    return;
  }

  const images = names.map((name) => {
    const image = new Image();
    image.src = `/portfolio/logos/${name}.webp`;
    return image;
  });
  const slicedImages = names.map((name) => {
    const image = new Image();
    image.src = `/portfolio/logos/sliced/${name}Sliced.webp`;
    return image;
  });

  let frame = 0;
  let spawnTimer = 0;
  let lastFrame = performance.now();
  let visible = false;
  let previousPointer: { x: number; y: number } | undefined;
  let disposed = false;

  const resize = (): void => {
    const bounds = host.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const spawn = (): void => {
    if (disposed || document.hidden) return;
    const count = Math.floor(Math.random() * 6) + 1;
    for (let index = 0; index < count; index += 1) {
      const imageIndex = Math.floor(Math.random() * images.length);
      const size = Math.max(
        48,
        Math.min(110, width * (window.innerWidth < 700 ? 0.18 : 0.09)),
      );
      sprites.push({
        x: Math.random() * Math.max(1, width - size) + size / 2,
        y: height + size,
        vx: (Math.random() - 0.5) * 70,
        vy: -(height * (0.8 + Math.random() * 0.5)),
        size,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 2,
        image: images[imageIndex],
        slicedImage: slicedImages[imageIndex],
        sliced: false,
        slicedAt: 0,
      });
    }
    if (sprites.length > 30) sprites.splice(0, sprites.length - 30);
  };

  const distanceToSegment = (
    point: { x: number; y: number },
    start: { x: number; y: number },
    end: { x: number; y: number },
  ): number => {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    const projection = lengthSquared
      ? Math.min(
          1,
          Math.max(
            0,
            ((point.x - start.x) * dx + (point.y - start.y) * dy) /
              lengthSquared,
          ),
        )
      : 0;
    return Math.hypot(
      point.x - (start.x + projection * dx),
      point.y - (start.y + projection * dy),
    );
  };

  const onPointerMove = (event: PointerEvent): void => {
    const bounds = canvas.getBoundingClientRect();
    const point = {
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
    };
    if (previousPointer) {
      for (const sprite of sprites) {
        if (
          !sprite.sliced &&
          distanceToSegment(
            { x: sprite.x, y: sprite.y },
            previousPointer,
            point,
          ) <
            sprite.size * 0.48
        ) {
          sprite.sliced = true;
          sprite.slicedAt = performance.now();
          sprite.vy = Math.min(sprite.vy, 120);
          sprite.rotationSpeed += (Math.random() - 0.5) * 7;
        }
      }
    }
    previousPointer = point;
  };

  const render = (now: number): void => {
    frame = 0;
    if (disposed || !visible || document.hidden) return;
    const delta = Math.min((now - lastFrame) / 1000, 0.04);
    lastFrame = now;
    spawnTimer += delta;
    if (spawnTimer >= (window.innerWidth < 700 ? 5 : 3)) {
      spawnTimer = 0;
      spawn();
    }

    context.clearRect(0, 0, width, height);
    sprites = sprites.filter(
      (sprite) => !sprite.sliced || now - sprite.slicedAt < 700,
    );
    for (const sprite of sprites) {
      sprite.vy += 900 * delta;
      sprite.x += sprite.vx * delta;
      sprite.y += sprite.vy * delta;
      sprite.rotation += sprite.rotationSpeed * delta;
      context.save();
      context.translate(sprite.x, sprite.y);
      context.rotate(sprite.rotation);
      context.shadowColor = "rgb(0 0 0 / 28%)";
      context.shadowBlur = 18;
      context.shadowOffsetY = 10;
      const image =
        sprite.sliced && sprite.slicedImage.complete
          ? sprite.slicedImage
          : sprite.image;
      if (image.complete && image.naturalWidth) {
        context.drawImage(
          image,
          -sprite.size / 2,
          -sprite.size / 2,
          sprite.size,
          sprite.size,
        );
      }
      context.restore();
    }

    frame = requestAnimationFrame(render);
  };
  const start = (): void => {
    if (visible && !document.hidden && !frame) {
      lastFrame = performance.now();
      frame = requestAnimationFrame(render);
    }
  };

  const onVisibility = (): void => {
    if (document.hidden) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    } else {
      start();
    }
  };

  const resizeObserver = new ResizeObserver(resize);
  const intersectionObserver = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    if (visible) start();
    else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  resizeObserver.observe(host);
  intersectionObserver.observe(host);
  canvas.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  resize();
  start();

  return () => {
    disposed = true;
    if (frame) cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    canvas.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("visibilitychange", onVisibility);
  };
});
</script>

<div bind:this={host} class="fruit-field">
	<canvas bind:this={canvas} aria-hidden="true"></canvas>
</div>

<style>
	.fruit-field,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	canvas {
		z-index: 1;
		display: block;
		touch-action: pan-y;
	}
</style>
