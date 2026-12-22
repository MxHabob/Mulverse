<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";

const SAMPLE_STEPS = 240;

let container: HTMLDivElement;
let svgEl: SVGSVGElement;
let strokePath: SVGPathElement;

type Point = { x: number; y: number };
type LookupSample = { y: number; len: number };

function catmullRomToSvgPath(points: Point[]): string {
  if (points.length < 2) return "";
  const commands = [`M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`];

  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;

    commands.push(
      `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
    );
  }

  return commands.join(" ");
}

function buildExpertiseSweepPath(
  width: number,
  height: number,
  padY: number,
  strokeWidth: number,
  isRtl: boolean,
): string {
  const startX = isRtl ? -strokeWidth * 0.6 : width + strokeWidth * 0.6;
  const endX = isRtl ? width + strokeWidth * 0.6 : -strokeWidth * 0.6;
  const spanY = Math.max(400, height);

  const points: Point[] = [
    { x: startX, y: padY },
    { x: isRtl ? width * 0.24 : width * 0.76, y: padY + spanY * 0.14 },
    { x: width * 0.5, y: padY + spanY * 0.34 },
    { x: isRtl ? width * 0.78 : width * 0.22, y: padY + spanY * 0.56 },
    { x: isRtl ? width * 0.35 : width * 0.65, y: padY + spanY * 0.78 },
    { x: endX, y: padY + spanY },
  ];

  return catmullRomToSvgPath(points);
}

function buildYToLengthLookup(
  path: SVGPathElement,
  totalLength: number,
): LookupSample[] {
  const samples: LookupSample[] = [];
  let maxY = 0;

  for (let i = 0; i <= SAMPLE_STEPS; i += 1) {
    const len = (totalLength * i) / SAMPLE_STEPS;
    const pt = path.getPointAtLength(len);
    maxY = Math.max(maxY, pt.y);
    samples.push({ y: maxY, len });
  }

  return samples;
}

function getLengthAtY(samples: LookupSample[], targetY: number): number {
  const first = samples[0];
  const last = samples[samples.length - 1];
  if (!first || targetY <= first.y) return 0;
  if (!last || targetY >= last.y) return last?.len ?? 0;

  let low = 0;
  let high = samples.length - 1;

  while (low < high) {
    const mid = (low + high) >> 1;
    if (samples[mid].y < targetY) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }

  const next = samples[low];
  const prev = samples[Math.max(0, low - 1)];
  const span = next.y - prev.y;
  if (span <= 0) return next.len;
  const ratio = (targetY - prev.y) / span;
  return prev.len + (next.len - prev.len) * ratio;
}

onMount(() => {
  if (!container || !svgEl || !strokePath) return;

  const pageEl = container.closest<HTMLElement>(".about-page");
  const targetEl = document.getElementById("expertise");
  const scroller = document.getElementById("main-content");

  let totalLength = 0;
  let totalHeight = 1;
  let samples: LookupSample[] = [];
  let trigger: ScrollTrigger | null = null;

  const updateDash = () => {
    if (!totalLength || !samples.length) return;
    if (prefersReducedMotion()) {
      strokePath.style.strokeDasharray = "none";
      strokePath.style.strokeDashoffset = "0";
      return;
    }

    const rect = container.getBoundingClientRect();
    const viewportCenter = window.innerHeight * 0.55;
    const targetY = Math.min(
      totalHeight,
      Math.max(0, viewportCenter - rect.top),
    );
    const drawn = getLengthAtY(samples, targetY);
    strokePath.style.strokeDashoffset = `${totalLength - drawn}`;
  };

  const syncGeometry = () => {
    if (!pageEl || !targetEl) return;
    const pageRect = pageEl.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const isRtl = document.documentElement.dir === "rtl";

    const width = Math.max(1, pageRect.width);
    const strokeWidth = Math.max(22, Math.min(38, width * 0.024));
    const padY = strokeWidth * 1.5;
    const top = Math.max(0, targetRect.top - pageRect.top - padY);
    const contentHeight = Math.max(400, targetRect.height);
    totalHeight = contentHeight + padY * 2;

    container.style.top = `${top}px`;
    container.style.height = `${totalHeight}px`;
    svgEl.setAttribute(
      "viewBox",
      `0 0 ${width.toFixed(1)} ${totalHeight.toFixed(1)}`,
    );
    strokePath.setAttribute("stroke-width", strokeWidth.toFixed(1));
    strokePath.setAttribute(
      "d",
      buildExpertiseSweepPath(width, contentHeight, padY, strokeWidth, isRtl),
    );

    totalLength = strokePath.getTotalLength();
    samples = buildYToLengthLookup(strokePath, totalLength);
    strokePath.style.strokeDasharray = prefersReducedMotion()
      ? "none"
      : `${totalLength}`;
    updateDash();
  };

  syncGeometry();

  const context = gsap.context(() => {
    trigger = ScrollTrigger.create({
      trigger: container,
      scroller: scroller ?? undefined,
      start: "top center",
      end: "bottom center",
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: updateDash,
      onRefresh: () => {
        syncGeometry();
        updateDash();
      },
    });
  }, container);

  const observer = new ResizeObserver(() => {
    syncGeometry();
    trigger?.refresh();
  });
  if (pageEl) observer.observe(pageEl);
  if (targetEl) observer.observe(targetEl);

  scroller?.addEventListener("scroll", updateDash, { passive: true });
  window.addEventListener("resize", syncGeometry, { passive: true });

  return () => {
    observer.disconnect();
    scroller?.removeEventListener("scroll", updateDash);
    window.removeEventListener("resize", syncGeometry);
    context.revert();
  };
});
</script>

<div class="about-svg-path" bind:this={container} aria-hidden="true">
	<svg
		bind:this={svgEl}
		class="about-svg-canvas"
		viewBox="0 0 1440 1200"
		fill="none"
		preserveAspectRatio="none"
	>
		<path
			bind:this={strokePath}
			class="about-svg-stroke"
			d="M 0 0 L 1440 1200"
			stroke-width="28"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
	</svg>
</div>

<style>
	.about-svg-path {
		position: absolute;
		top: 0;
		inset-inline: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		z-index: 1;
		overflow-x: clip;
		overflow-y: visible;
	}

	.about-svg-canvas {
		display: block;
		width: 100%;
		height: 100%;
	}

	.about-svg-stroke {
		stroke: rgb(255 255 255 / 88%);
		will-change: stroke-dashoffset;
	}
</style>
