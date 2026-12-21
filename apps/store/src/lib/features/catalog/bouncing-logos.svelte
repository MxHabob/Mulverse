<script lang="ts">
import { observeReducedMotion, prefersReducedMotion } from "@mulverse/ui";
import { getText } from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import { onMount } from "svelte";
import AppLogo, {
  getPreparedAppLogoUri,
  isWhitePlateApp,
} from "#lib/components/app-logo.svelte";
import type { StoreLocale } from "#lib/i18n.js";
import { pulseMascot } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";
import { getStoreIsDark } from "#lib/theme.svelte.js";

type Props = {
  apps: readonly App[];
  locale: StoreLocale;
  paused?: boolean;
  onSelectApp?: (app: App, originEl?: HTMLElement | null) => void;
};

type Sprite = {
  app: App;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  rotationSpeed: number;
  scalePop: number;
  lastImpulseAt: number;
};

type BakedSprite = {
  canvas: HTMLCanvasElement;
  ready: boolean;
};

const flagshipOrder = [
  "chatgpt",
  "claude",
  "gemini",
  "antigravity",
  "cursor",
  "canva",
  "shahid-vip",
  "netflix",
  "youtube",
  "capcut",
  "deepseek-api",
  "codex-api",
  "spotify",
  "prime-video",
  "elevenlabs",
  "midjourney",
  "perplexity",
  "proton",
  "nordvpn",
  "figma",
  "adobe",
  "api-gpt",
  "notion",
  "pixverse",
  "krea",
  "aws",
];

let { apps, locale, paused = false, onSelectApp }: Props = $props();

const isDark = $derived(getStoreIsDark());
let reducedMotion = $state(false);
let hoveredApp = $state<App | null>(null);
let hostEl = $state<HTMLDivElement | null>(null);
let canvasEl = $state<HTMLCanvasElement | null>(null);

const staticShowcaseApps = $derived.by(() => {
  const bySlug = new Map(apps.map((entry) => [entry.slug, entry]));
  const picked: App[] = [];
  for (const slug of flagshipOrder) {
    const found = bySlug.get(slug);
    if (found) picked.push(found);
  }
  for (const app of apps) {
    if (picked.length >= 28) break;
    if (!picked.some((entry) => entry.id === app.id)) {
      picked.push(app);
    }
  }
  return picked;
});

let externalPaused = false;
let themeDarkFlag = false;
let currentLocaleFlag: StoreLocale = "ar";
let resetCacheSignal: (() => void) | null = null;
let syncPausedSignal: (() => void) | null = null;

$effect(() => {
  externalPaused = paused;
  syncPausedSignal?.();
});

$effect(() => {
  const nextDark = isDark;
  currentLocaleFlag = locale;
  if (nextDark !== themeDarkFlag) {
    themeDarkFlag = nextDark;
    resetCacheSignal?.();
  }
});

function shuffleApps(list: readonly App[]): App[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function buildInitialDeck(list: readonly App[]): App[] {
  const flagshipSet = new Set(flagshipOrder);
  const opening: App[] = [];
  const rest: App[] = [];
  for (const app of list) {
    if (flagshipSet.has(app.slug)) opening.push(app);
    else rest.push(app);
  }
  return [...shuffleApps(opening), ...shuffleApps(rest)];
}

onMount(() => {
  reducedMotion = prefersReducedMotion();
  themeDarkFlag = getStoreIsDark();
  currentLocaleFlag = locale;

  const stopMotionObserver = observeReducedMotion((nextReduced) => {
    reducedMotion = nextReduced;
    syncPausedSignal?.();
  });

  if (!canvasEl || !hostEl || apps.length === 0) {
    return () => {
      stopMotionObserver();
    };
  }

  const context = canvasEl.getContext("2d", { alpha: true });
  if (!context) {
    return () => {
      stopMotionObserver();
    };
  }

  const lowPower =
    (typeof navigator !== "undefined" &&
      typeof navigator.hardwareConcurrency === "number" &&
      navigator.hardwareConcurrency <= 4) ||
    window.innerWidth < 768;

  const bakedCache = new Map<string, BakedSprite>();
  let deck = buildInitialDeck(apps);
  let deckCursor = 0;
  let sprites: Sprite[] = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let spawnTimer = 0;
  let lastFrame = performance.now();
  let visible = false;
  let disposed = false;
  let hasInitialBurst = false;
  let previousPointer: { x: number; y: number; time: number } | undefined;

  const bakeOffscreen = (
    app: App,
    image: HTMLImageElement,
    target: BakedSprite,
  ): void => {
    const bakeSize = lowPower ? 112 : 148;
    const pad = Math.round(bakeSize * 0.16);
    const inner = bakeSize - pad * 2;
    const offscreen = target.canvas;
    offscreen.width = bakeSize;
    offscreen.height = bakeSize;
    const ctx = offscreen.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, bakeSize, bakeSize);
    ctx.save();
    ctx.shadowColor = themeDarkFlag
      ? "rgba(0, 0, 0, 0.36)"
      : "rgba(0, 0, 0, 0.09)";
    ctx.shadowBlur = lowPower ? 6 : 10;
    ctx.shadowOffsetY = lowPower ? 3 : 5;

    const whitePlate = isWhitePlateApp(app.slug);
    if (whitePlate) {
      const r = Math.round(inner * 0.22);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(pad, pad, inner, inner, r);
      ctx.fill();
      ctx.shadowColor = "transparent";
    }

    const natW = image.naturalWidth || 1;
    const natH = image.naturalHeight || 1;
    const ratio = natW / natH;
    const maxDraw = whitePlate ? inner * 0.78 : inner;
    let drawW = maxDraw;
    let drawH = maxDraw;
    if (ratio > 1) {
      drawH = maxDraw / ratio;
    } else {
      drawW = maxDraw * ratio;
    }

    ctx.drawImage(
      image,
      (bakeSize - drawW) / 2,
      (bakeSize - drawH) / 2,
      drawW,
      drawH,
    );
    ctx.restore();
    target.ready = true;
  };

  const ensureSpriteImage = (app: App): BakedSprite | null => {
    const cacheKey = `${app.slug}:${themeDarkFlag ? "d" : "l"}`;
    const existing = bakedCache.get(cacheKey);
    if (existing) return existing;

    const uri = getPreparedAppLogoUri(app, currentLocaleFlag, themeDarkFlag);
    if (!uri) return null;

    const entry: BakedSprite = {
      canvas: document.createElement("canvas"),
      ready: false,
    };
    bakedCache.set(cacheKey, entry);

    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (!disposed) {
        bakeOffscreen(app, img, entry);
      }
    };
    img.src = uri;
    return entry;
  };

  const nextCatalogApp = (): App => {
    if (deckCursor >= deck.length) {
      deck = shuffleApps(apps);
      deckCursor = 0;
    }
    const app = deck[deckCursor];
    deckCursor += 1;
    return app;
  };

  const resize = (): void => {
    if (!hostEl || !canvasEl) return;
    const bounds = hostEl.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.5);
    canvasEl.width = Math.round(width * dpr);
    canvasEl.height = Math.round(height * dpr);
    canvasEl.style.width = `${width}px`;
    canvasEl.style.height = `${height}px`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const spawnVolley = (count: number, originX?: number): void => {
    if (disposed || !width || !height) return;
    const maxSprites = lowPower ? 8 : 14;
    const isNarrow = width < 700;
    const baseSize = Math.max(
      48,
      Math.min(78, width * (isNarrow ? 0.135 : 0.058)),
    );

    for (let i = 0; i < count; i += 1) {
      const app = nextCatalogApp();
      ensureSpriteImage(app);
      const size = baseSize * (0.86 + Math.random() * 0.28);
      const margin = size * 0.85;
      const usableWidth = Math.max(1, width - margin * 2);
      const laneStart = (i / Math.max(1, count)) * usableWidth;
      const laneWidth = usableWidth / Math.max(1, count);
      const x =
        originX !== undefined
          ? Math.max(
              margin,
              Math.min(width - margin, originX + (Math.random() - 0.5) * 160),
            )
          : margin + laneStart + Math.random() * laneWidth;

      // Gentle arc reaching 62%–92% of stage height
      const gravity = isNarrow ? 740 : 820;
      const targetPeak = height * (0.58 + Math.random() * 0.34);
      const vy = -Math.sqrt(2 * gravity * targetPeak);
      const centerBias = (width / 2 - x) * (0.08 + Math.random() * 0.1);
      const vx = centerBias + (Math.random() - 0.5) * 100;

      sprites.push({
        app,
        x,
        y: height + size * 0.65 + i * 22,
        vx,
        vy,
        size,
        rotation: (Math.random() - 0.5) * 0.6,
        rotationSpeed: (Math.random() - 0.5) * 1.9,
        scalePop: 1,
        lastImpulseAt: 0,
      });
    }

    if (sprites.length > maxSprites) {
      sprites.splice(0, sprites.length - maxSprites);
    }
  };

  const findSpriteAt = (x: number, y: number): Sprite | undefined => {
    for (let i = sprites.length - 1; i >= 0; i -= 1) {
      const sprite = sprites[i];
      if (Math.hypot(x - sprite.x, y - sprite.y) <= sprite.size * 0.52) {
        return sprite;
      }
    }
    return undefined;
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (!canvasEl || reducedMotion || externalPaused) return;
    const bounds = canvasEl.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const now = performance.now();

    const hit = findSpriteAt(x, y);
    if (hit?.app.id !== hoveredApp?.id) {
      hoveredApp = hit?.app ?? null;
    }

    if (previousPointer) {
      const dt = Math.max(8, now - previousPointer.time) / 1000;
      const pvx = Math.max(-780, Math.min(780, (x - previousPointer.x) / dt));
      const pvy = Math.max(-780, Math.min(780, (y - previousPointer.y) / dt));
      const speed = Math.hypot(pvx, pvy);

      if (speed > 45) {
        for (const sprite of sprites) {
          if (now - sprite.lastImpulseAt < 110) continue;
          const dist = Math.hypot(x - sprite.x, y - sprite.y);
          if (dist < sprite.size * 0.68) {
            sprite.vx = sprite.vx * 0.45 + pvx * 0.34;
            sprite.vy = Math.min(sprite.vy * 0.3, -240) + pvy * 0.22;
            sprite.rotationSpeed += (pvx / 420) * 2.2;
            sprite.scalePop = 1.2;
            sprite.lastImpulseAt = now;
          }
        }
      }
    }
    previousPointer = { x, y, time: now };
  };

  const onPointerLeave = (): void => {
    previousPointer = undefined;
    hoveredApp = null;
  };

  const onCanvasClick = (event: MouseEvent): void => {
    if (!canvasEl || reducedMotion) return;
    const bounds = canvasEl.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const hit = findSpriteAt(x, y);

    if (hit && onSelectApp) {
      pulseMascot(480);
      onSelectApp(hit.app, null);
      return;
    }

    // Playful tap-to-launch burst of product logos
    pulseMascot(360);
    spawnVolley(lowPower ? 2 : 3, x);
  };

  const canRun = (): boolean =>
    !disposed &&
    visible &&
    !document.hidden &&
    !externalPaused &&
    !reducedMotion;

  const stop = (): void => {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  const render = (now: number): void => {
    frame = 0;
    if (!canRun()) return;

    const delta = Math.min((now - lastFrame) / 1000, 0.04);
    lastFrame = now;
    const isNarrow = width < 700;
    const gravity = isNarrow ? 740 : 820;

    spawnTimer += delta;
    const spawnInterval = lowPower ? 3.2 : 2.35;
    if (!hasInitialBurst && width > 0 && height > 0) {
      hasInitialBurst = true;
      spawnVolley(lowPower ? 4 : 5);
      spawnTimer = 0;
    } else if (spawnTimer >= spawnInterval) {
      spawnTimer = 0;
      const count = lowPower
        ? Math.floor(Math.random() * 2) + 2
        : Math.floor(Math.random() * 2) + 2;
      spawnVolley(count);
    }

    context.clearRect(0, 0, width, height);

    const alive: Sprite[] = [];
    for (const sprite of sprites) {
      sprite.vy += gravity * delta;
      sprite.x += sprite.vx * delta;
      sprite.y += sprite.vy * delta;
      sprite.rotation += sprite.rotationSpeed * delta;
      sprite.scalePop += (1 - sprite.scalePop) * Math.min(1, delta * 9);

      // Soft horizontal wall bounce
      const half = sprite.size * 0.45;
      if (sprite.x < half && sprite.vx < 0) {
        sprite.x = half;
        sprite.vx = -sprite.vx * 0.72;
      } else if (sprite.x > width - half && sprite.vx > 0) {
        sprite.x = width - half;
        sprite.vx = -sprite.vx * 0.72;
      }

      if (sprite.y > height + sprite.size * 1.4 && sprite.vy > 0) {
        continue;
      }
      alive.push(sprite);

      const baked = ensureSpriteImage(sprite.app);
      if (baked?.ready) {
        const drawSize = sprite.size * 1.28 * sprite.scalePop;
        context.save();
        context.translate(sprite.x, sprite.y);
        context.rotate(sprite.rotation);
        context.drawImage(
          baked.canvas,
          -drawSize / 2,
          -drawSize / 2,
          drawSize,
          drawSize,
        );
        context.restore();
      }
    }
    sprites = alive;

    frame = requestAnimationFrame(render);
  };

  const start = (): void => {
    if (!canRun() || frame) return;
    lastFrame = performance.now();
    frame = requestAnimationFrame(render);
  };

  resetCacheSignal = () => {
    bakedCache.clear();
    for (const sprite of sprites) {
      ensureSpriteImage(sprite.app);
    }
  };

  syncPausedSignal = () => {
    if (canRun()) start();
    else stop();
  };

  const onVisibilityChange = (): void => {
    if (document.hidden) stop();
    else start();
  };

  const resizeObserver = new ResizeObserver(resize);
  const intersectionObserver = new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) start();
      else stop();
    },
    { rootMargin: "60px 0px" },
  );

  resizeObserver.observe(hostEl);
  intersectionObserver.observe(hostEl);
  canvasEl.addEventListener("pointermove", onPointerMove, { passive: true });
  canvasEl.addEventListener("pointerleave", onPointerLeave);
  canvasEl.addEventListener("click", onCanvasClick);
  document.addEventListener("visibilitychange", onVisibilityChange);
  resize();

  return () => {
    disposed = true;
    stop();
    stopMotionObserver();
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    canvasEl?.removeEventListener("pointermove", onPointerMove);
    canvasEl?.removeEventListener("pointerleave", onPointerLeave);
    canvasEl?.removeEventListener("click", onCanvasClick);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    bakedCache.clear();
    resetCacheSignal = null;
    syncPausedSignal = null;
  };
});
</script>

{#if reducedMotion}
	<!-- Accessible static fallback constellation for prefers-reduced-motion -->
	<div class="relative z-[2] mx-auto mt-10 flex max-w-4xl flex-wrap items-center justify-center gap-4 px-4">
		{#each staticShowcaseApps as app (app.id)}
			<button
				type="button"
				class="grid size-13 cursor-pointer place-items-center rounded-xl transition-transform duration-200 hover:-translate-y-0.5 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:size-15"
				aria-label={`${m.store_open_details({}, { locale })} ${getText(app.name, locale)}`}
				onclick={(event) => onSelectApp?.(app, event.currentTarget)}
			>
				<AppLogo {app} {locale} size={46} framed={false} decorative />
			</button>
		{/each}
	</div>
{:else}
	<div bind:this={hostEl} class="bouncing-field">
		<canvas
			bind:this={canvasEl}
			class:is-hovering={hoveredApp !== null}
			aria-hidden="true"
		></canvas>
	</div>

	{#if hoveredApp}
		<div
			class="pointer-events-none absolute bottom-6 left-1/2 z-[3] inline-flex -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-[color-mix(in_oklch,var(--canvas)_90%,transparent)] px-3.5 py-1.5 text-[13px] font-medium text-foreground backdrop-blur-md"
			aria-live="polite"
		>
			<AppLogo app={hoveredApp} {locale} size={18} framed={false} decorative />
			<span dir="auto">{getText(hoveredApp.name, locale)}</span>
		</div>
	{/if}
{/if}

<style>
	.bouncing-field,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	canvas {
		z-index: 1;
		display: block;
		cursor: crosshair;
		touch-action: pan-y;
	}

	canvas.is-hovering {
		cursor: pointer;
	}
</style>
