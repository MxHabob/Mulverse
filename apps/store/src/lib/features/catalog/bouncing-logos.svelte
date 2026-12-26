<script lang="ts">
import type { App } from "@mulverse/catalog";
import { observeReducedMotion, prefersReducedMotion } from "@mulverse/ui";
import { onMount } from "svelte";
import {
  getPreparedAppLogoUri,
  isWhitePlateApp,
} from "#lib/components/app-logo.svelte";
import type { StoreLocale } from "#lib/i18n.js";
import { pulseMascot } from "#lib/mascot.svelte.js";
import { getStoreIsDark } from "#lib/theme.svelte.js";

type Props = {
  apps: readonly App[];
  locale: StoreLocale;
  paused?: boolean;
  onSelectApp?: (app: App, originEl?: HTMLElement | null) => void;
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

let { apps, locale, paused = false }: Props = $props();

const isDark = $derived(getStoreIsDark());
let hostEl = $state<HTMLDivElement | null>(null);

const orderedApps = $derived.by(() => {
  const bySlug = new Map(apps.map((entry) => [entry.slug, entry]));
  const picked: App[] = [];
  for (const slug of flagshipOrder) {
    const found = bySlug.get(slug);
    if (found) picked.push(found);
  }
  for (const app of apps) {
    if (!picked.some((entry) => entry.id === app.id)) {
      picked.push(app);
    }
  }
  return picked;
});

onMount(() => {
  if (!hostEl || prefersReducedMotion() || orderedApps.length === 0) {
    return;
  }

  const container = hostEl.parentElement;
  if (!container) return;

  let reduced = prefersReducedMotion();
  const stopMotionObserver = observeReducedMotion((nextReduced) => {
    reduced = nextReduced;
    if (reduced) {
      hostEl?.replaceChildren();
    }
  });

  let lastX = 0;
  let lastY = 0;
  let prevX = 0;
  let prevY = 0;
  let hasMoved = false;
  let leakIndex = 0;

  const MAX_ACTIVE_LEAKS = 28;
  const SPAWN_DISTANCE_THRESHOLD = 48;

  let gsapApi: typeof import("gsap").gsap | null = null;
  void import("gsap").then((mod) => {
    gsapApi = mod.gsap;
  });

  const spawnLeak = (
    clientX: number,
    clientY: number,
    vx: number,
    vy: number,
    scaleFactor = 1,
  ): void => {
    if (!gsapApi || !hostEl || reduced || paused || orderedApps.length === 0) {
      return;
    }

    const rect = hostEl.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    if (hostEl.childElementCount >= MAX_ACTIVE_LEAKS) {
      hostEl.firstElementChild?.remove();
    }

    const app = orderedApps[leakIndex % orderedApps.length];
    leakIndex += 1;
    if (!app) return;

    const src = getPreparedAppLogoUri(app, locale, isDark);
    if (!src) return;

    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.draggable = false;
    img.decoding = "async";
    img.className = isWhitePlateApp(app.slug)
      ? "store-logo-leak store-logo-leak-plate"
      : "store-logo-leak";

    const baseRotation = (Math.random() - 0.5) * 34;
    const driftRotation = (Math.random() - 0.5) * 28;

    hostEl.appendChild(img);

    gsapApi.set(img, {
      left: x,
      top: y,
      xPercent: -50,
      yPercent: -50,
      scale: 0.15,
      rotation: baseRotation,
      opacity: 0,
    });

    const tl = gsapApi.timeline({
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
    if (event.pointerType === "touch" || reduced || paused) return;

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
    if (reduced || paused) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("a, button")) return;

    pulseMascot(360);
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
    stopMotionObserver();
    container.removeEventListener("pointermove", handlePointerMove);
    container.removeEventListener("pointerdown", handlePointerDown);
    hostEl?.replaceChildren();
  };
});
</script>

<div class="store-logo-leaks" bind:this={hostEl} aria-hidden="true"></div>

<style>
	.store-logo-leaks {
		position: absolute;
		inset: 0;
		z-index: 3;
		overflow: hidden;
		pointer-events: none;
	}

	.store-logo-leaks :global(.store-logo-leak) {
		position: absolute;
		width: clamp(3.75rem, 5.8vw, 6.25rem);
		height: clamp(3.75rem, 5.8vw, 6.25rem);
		object-fit: contain;
		pointer-events: none;
		user-select: none;
		will-change: transform, opacity;
	}

	.store-logo-leaks :global(.store-logo-leak-plate) {
		padding: 0.5rem;
		border-radius: var(--radius-control);
		background: #ffffff;
	}
</style>
