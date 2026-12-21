<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";

type ShapeKind = "orbit" | "ring" | "diamond" | "hex" | "spark";

type Sprite = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  rotationSpeed: number;
  kind: ShapeKind;
  accent: boolean;
  sliced: boolean;
  slicedAt: number;
};

const kinds: ShapeKind[] = ["orbit", "ring", "diamond", "hex", "spark"];

let host: HTMLDivElement;
let canvas: HTMLCanvasElement;
let sprites: Sprite[] = [];
let width = 0;
let height = 0;

function readPalette(): { primary: string; stroke: string; muted: string } {
  const styles = getComputedStyle(document.documentElement);
  return {
    primary: styles.getPropertyValue("--brand-primary").trim() || "#2f5bea",
    stroke: styles.getPropertyValue("--foreground").trim() || "#141414",
    muted: styles.getPropertyValue("--muted-foreground").trim() || "#737373",
  };
}

function drawShape(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  palette: { primary: string; stroke: string; muted: string },
  alpha: number,
): void {
  const radius = sprite.size * 0.44;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = sprite.accent ? palette.primary : palette.muted;
  ctx.fillStyle = sprite.accent ? palette.primary : palette.stroke;
  ctx.lineWidth = sprite.sliced ? 1.5 : 2.1;

  if (sprite.kind === "orbit") {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(radius * 0.72, -radius * 0.45, radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (sprite.kind === "ring") {
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.85, 0.2, Math.PI * 1.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
    ctx.stroke();
  } else if (sprite.kind === "diamond") {
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius * 0.86, 0);
    ctx.lineTo(0, radius);
    ctx.lineTo(-radius * 0.86, 0);
    ctx.closePath();
    ctx.stroke();
  } else if (sprite.kind === "hex") {
    ctx.beginPath();
    for (let step = 0; step < 6; step += 1) {
      const angle = (step * Math.PI) / 3;
      const px = Math.cos(angle) * radius * 0.85;
      const py = Math.sin(angle) * radius * 0.85;
      if (step === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-radius * 0.8, 0);
    ctx.lineTo(radius * 0.8, 0);
    ctx.moveTo(0, -radius * 0.8);
    ctx.lineTo(0, radius * 0.8);
    ctx.stroke();
  }

  ctx.restore();
}

onMount(() => {
  if (prefersReducedMotion()) return;

  const context = canvas.getContext("2d");
  if (!context) {
    console.error("[OrbitalField] Canvas 2D is unavailable.");
    return;
  }

  let palette = readPalette();
  let frame = 0;
  let spawnTimer = 0;
  let lastFrame = performance.now();
  let visible = false;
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

  const spawn = (originX?: number, originY?: number): void => {
    if (disposed || document.hidden || !width || !height) return;
    const count = originX !== undefined ? 4 : Math.floor(Math.random() * 4) + 2;
    for (let index = 0; index < count; index += 1) {
      const size = Math.max(
        40,
        Math.min(82, width * (window.innerWidth < 700 ? 0.14 : 0.065)),
      );
      sprites.push({
        x: originX ?? Math.random() * Math.max(1, width - size) + size / 2,
        y: originY ?? height + size,
        vx: (Math.random() - 0.5) * 110,
        vy: -(
          height * (originY !== undefined ? 0.48 : 0.72 + Math.random() * 0.35)
        ),
        size,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 2.2,
        kind: kinds[Math.floor(Math.random() * kinds.length)],
        accent: Math.random() > 0.35,
        sliced: false,
        slicedAt: 0,
      });
    }
    if (sprites.length > 26) sprites.splice(0, sprites.length - 26);
  };

  const render = (now: number): void => {
    frame = 0;
    if (disposed || !visible || document.hidden) return;
    const delta = Math.min((now - lastFrame) / 1000, 0.04);
    lastFrame = now;
    spawnTimer += delta;
    if (spawnTimer >= (window.innerWidth < 700 ? 4.5 : 2.8)) {
      spawnTimer = 0;
      spawn();
    }

    context.clearRect(0, 0, width, height);
    sprites = sprites.filter((sprite) => sprite.y < height + sprite.size * 2);
    for (const sprite of sprites) {
      sprite.vy += 680 * delta;
      sprite.x += sprite.vx * delta;
      sprite.y += sprite.vy * delta;
      sprite.rotation += sprite.rotationSpeed * delta;

      context.save();
      context.translate(sprite.x, sprite.y);
      context.rotate(sprite.rotation);
      drawShape(context, sprite, palette, 0.25);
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

  const themeObserver = new MutationObserver(() => {
    palette = readPalette();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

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
  document.addEventListener("visibilitychange", onVisibility);
  resize();
  start();

  return () => {
    disposed = true;
    if (frame) cancelAnimationFrame(frame);
    themeObserver.disconnect();
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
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
		pointer-events: none;
	}

	canvas {
		z-index: 1;
		display: block;
	}
</style>
