<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";

const SAMPLE_STEPS = 240;

let containerOne: HTMLDivElement;
let svgOne: SVGSVGElement;
let pathOne: SVGPathElement;

let containerTwo: HTMLDivElement;
let svgTwo: SVGSVGElement;
let pathTwo: SVGPathElement;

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

function buildUpperPath(params: {
  startX: number;
  endX: number;
  startY: number;
  endY: number;
  width: number;
  isRtl: boolean;
  portraitBox: {
    left: number;
    right: number;
    top: number;
    bottom: number;
  } | null;
  visionCenterY: number | null;
}): string {
  const {
    startX,
    endX,
    startY,
    endY,
    width,
    isRtl,
    portraitBox,
    visionCenterY,
  } = params;
  const points: Point[] = [];
  const leftX = Math.max(width * 0.1, 44);
  const rightX = Math.min(width * 0.9, width - 44);
  const midX = width * 0.5;
  const nearSideX = isRtl ? leftX : rightX;
  const farSideX = isRtl ? rightX : leftX;

  points.push({ x: startX, y: startY });

  if (portraitBox) {
    const pW = portraitBox.right - portraitBox.left;
    const pH = portraitBox.bottom - portraitBox.top;
    const pCx = portraitBox.left + pW * 0.5;
    const outerSideX = isRtl
      ? Math.max(24, portraitBox.left - 24)
      : Math.min(width - 24, portraitBox.right + 24);

    points.push({
      x: isRtl ? width * 0.22 : width * 0.78,
      y: startY + 70,
    });
    points.push({
      x: pCx + (isRtl ? pW * 0.14 : -pW * 0.14),
      y: Math.max(startY + 130, portraitBox.top - 24),
    });
    points.push({
      x: outerSideX,
      y: portraitBox.top + pH * 0.55,
    });
    points.push({
      x: pCx + (isRtl ? pW * 0.25 : -pW * 0.25),
      y: portraitBox.bottom + 24,
    });
    points.push({
      x: farSideX,
      y: portraitBox.bottom + 220,
    });
  } else {
    points.push({ x: nearSideX, y: startY + 180 });
    points.push({ x: farSideX, y: startY + 420 });
  }

  // Orbit smoothly around the #vision quote section ("مستقبل أكثر ترابطًا")
  if (visionCenterY !== null) {
    const rX = Math.min(width * 0.34, 420);
    const rY = Math.min(260, Math.max(150, (endY - startY) * 0.12));
    const lastY = points[points.length - 1].y;
    const entryY = Math.max(lastY + 120, visionCenterY - rY);

    points.push({ x: midX, y: entryY });
    points.push({ x: midX + (isRtl ? -rX : rX), y: entryY + rY * 0.65 });
    points.push({ x: midX, y: entryY + rY * 1.45 });
    points.push({ x: midX + (isRtl ? rX : -rX), y: entryY + rY * 2.15 });
  }

  const lastPt = points[points.length - 1];
  const remainingY = Math.max(160, endY - lastPt.y);
  points.push({
    x: isRtl ? width * 0.72 : width * 0.28,
    y: lastPt.y + remainingY * 0.5,
  });
  points.push({ x: endX, y: endY });
  return catmullRomToSvgPath(points);
}

function buildPortalContinuationPath(params: {
  startX: number;
  endX: number;
  startY: number;
  endY: number;
  width: number;
  isRtl: boolean;
}): string {
  const { startX, endX, startY, endY, width, isRtl } = params;
  const spanY = Math.max(320, endY - startY);
  const leftX = width * 0.18;
  const rightX = width * 0.82;
  const midX = width * 0.5;

  const points: Point[] = [
    { x: startX, y: startY },
    { x: isRtl ? rightX : leftX, y: startY + spanY * 0.16 },
    { x: midX, y: startY + spanY * 0.36 },
    { x: isRtl ? leftX : rightX, y: startY + spanY * 0.58 },
    { x: isRtl ? width * 0.32 : width * 0.68, y: startY + spanY * 0.78 },
    { x: endX, y: endY },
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
  if (!containerOne || !svgOne || !pathOne) return;

  const homeEl = containerOne.closest<HTMLElement>(".web-home");
  const startEl =
    document.querySelector<HTMLElement>("#about .about-heading") ??
    document.getElementById("about");
  const portraitEl = document.querySelector<HTMLElement>("#about .portrait");
  const visionEl = document.getElementById("vision");
  const productsEl = document.getElementById("products");
  const portalEl = document.getElementById("portal");
  const scroller = document.getElementById("main-content");

  let lenOne = 0;
  let heightOne = 1;
  let samplesOne: LookupSample[] = [];
  let triggerOne: ScrollTrigger | null = null;

  let lenTwo = 0;
  let heightTwo = 1;
  let samplesTwo: LookupSample[] = [];
  let triggerTwo: ScrollTrigger | null = null;

  const updateSegment = (
    el: HTMLDivElement,
    path: SVGPathElement,
    totalLen: number,
    totalHeight: number,
    samples: LookupSample[],
  ) => {
    if (!totalLen || !samples.length) return;
    if (prefersReducedMotion()) {
      path.style.strokeDasharray = "none";
      path.style.strokeDashoffset = "0";
      return;
    }

    const rect = el.getBoundingClientRect();
    const viewportCenter = window.innerHeight * 0.5;
    const targetY = Math.min(
      totalHeight,
      Math.max(0, viewportCenter - rect.top),
    );
    const drawn = getLengthAtY(samples, targetY);
    path.style.strokeDashoffset = `${totalLen - drawn}`;
  };

  const updateAllFromViewport = () => {
    updateSegment(containerOne, pathOne, lenOne, heightOne, samplesOne);
    if (containerTwo && pathTwo) {
      updateSegment(containerTwo, pathTwo, lenTwo, heightTwo, samplesTwo);
    }
  };

  const syncGeometry = () => {
    if (!homeEl || !startEl || !productsEl) return;
    const homeRect = homeEl.getBoundingClientRect();
    const startRect = startEl.getBoundingClientRect();
    const productsRect = productsEl.getBoundingClientRect();
    const isRtl = document.documentElement.dir === "rtl";

    const width = Math.max(1, homeRect.width);
    const strokeWidth = Math.max(22, Math.min(40, width * 0.025));
    const padY = strokeWidth * 1.5;

    // Segment 1: from #about .about-heading to the start of #products
    const anchorY = startRect.top + startRect.height * 0.45;
    const startX1 = isRtl ? -strokeWidth * 0.6 : width + strokeWidth * 0.6;
    const endX1 = isRtl ? width + strokeWidth * 0.6 : -strokeWidth * 0.6;
    const top1 = Math.max(0, anchorY - homeRect.top - padY);
    const contentHeight1 = Math.max(1, productsRect.top - anchorY);
    const totalHeight1 = contentHeight1 + padY * 2;

    let portraitBox: {
      left: number;
      right: number;
      top: number;
      bottom: number;
    } | null = null;

    if (portraitEl) {
      const pRect = portraitEl.getBoundingClientRect();
      portraitBox = {
        left: pRect.left - homeRect.left,
        right: pRect.right - homeRect.left,
        top: pRect.top - anchorY + padY,
        bottom: pRect.bottom - anchorY + padY,
      };
    }

    const visionRect = visionEl?.getBoundingClientRect();
    const visionCenterY = visionRect
      ? visionRect.top - anchorY + padY + visionRect.height * 0.45
      : null;

    heightOne = totalHeight1;
    containerOne.style.top = `${top1}px`;
    containerOne.style.height = `${totalHeight1}px`;
    svgOne.setAttribute(
      "viewBox",
      `0 0 ${width.toFixed(1)} ${totalHeight1.toFixed(1)}`,
    );
    pathOne.setAttribute("stroke-width", strokeWidth.toFixed(1));
    pathOne.setAttribute(
      "d",
      buildUpperPath({
        startX: startX1,
        endX: endX1,
        startY: padY,
        endY: padY + contentHeight1,
        width,
        isRtl,
        portraitBox,
        visionCenterY,
      }),
    );

    lenOne = pathOne.getTotalLength();
    samplesOne = buildYToLengthLookup(pathOne, lenOne);
    pathOne.style.strokeDasharray = prefersReducedMotion()
      ? "none"
      : `${lenOne}`;

    // Segment 2: continues right after #products into #portal
    if (portalEl && containerTwo && svgTwo && pathTwo) {
      const portalRect = portalEl.getBoundingClientRect();
      const startY2 = productsRect.bottom - 120;
      const endY2 = portalRect.top + window.innerHeight * 0.72;
      const contentHeight2 = Math.max(240, endY2 - startY2);
      const totalHeight2 = contentHeight2 + padY * 2;
      const top2 = Math.max(0, startY2 - homeRect.top - padY);
      const startX2 = endX1;
      const endX2 = isRtl ? -strokeWidth * 0.6 : width + strokeWidth * 0.6;

      heightTwo = totalHeight2;
      containerTwo.style.top = `${top2}px`;
      containerTwo.style.height = `${totalHeight2}px`;
      svgTwo.setAttribute(
        "viewBox",
        `0 0 ${width.toFixed(1)} ${totalHeight2.toFixed(1)}`,
      );
      pathTwo.setAttribute("stroke-width", strokeWidth.toFixed(1));
      pathTwo.setAttribute(
        "d",
        buildPortalContinuationPath({
          startX: startX2,
          endX: endX2,
          startY: padY,
          endY: padY + contentHeight2,
          width,
          isRtl,
        }),
      );

      lenTwo = pathTwo.getTotalLength();
      samplesTwo = buildYToLengthLookup(pathTwo, lenTwo);
      pathTwo.style.strokeDasharray = prefersReducedMotion()
        ? "none"
        : `${lenTwo}`;
    }

    updateAllFromViewport();
  };

  syncGeometry();

  const context = gsap.context(() => {
    triggerOne = ScrollTrigger.create({
      trigger: containerOne,
      scroller: scroller ?? undefined,
      start: "top center",
      end: "bottom center",
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: updateAllFromViewport,
      onRefresh: () => {
        syncGeometry();
        updateAllFromViewport();
      },
    });

    if (containerTwo) {
      triggerTwo = ScrollTrigger.create({
        trigger: containerTwo,
        scroller: scroller ?? undefined,
        start: "top center",
        end: "bottom center",
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: updateAllFromViewport,
      });
    }
  }, homeEl ?? containerOne);

  scroller?.addEventListener("scroll", updateAllFromViewport, {
    passive: true,
  });
  window.addEventListener("resize", syncGeometry, { passive: true });

  const observer = new ResizeObserver(() => {
    syncGeometry();
    triggerOne?.refresh();
    triggerTwo?.refresh();
  });
  if (homeEl) observer.observe(homeEl);
  if (startEl) observer.observe(startEl);
  if (portraitEl) observer.observe(portraitEl);
  if (productsEl) observer.observe(productsEl);
  if (portalEl) observer.observe(portalEl);

  const introSettleTimer = window.setTimeout(() => {
    syncGeometry();
    triggerOne?.refresh();
    triggerTwo?.refresh();
  }, 1800);

  return () => {
    window.clearTimeout(introSettleTimer);
    observer.disconnect();
    scroller?.removeEventListener("scroll", updateAllFromViewport);
    window.removeEventListener("resize", syncGeometry);
    context.revert();
  };
});
</script>

<div class="svg-path" bind:this={containerOne} aria-hidden="true">
	<svg
		bind:this={svgOne}
		class="svg-path-canvas"
		viewBox="0 0 1000 3200"
		fill="none"
		preserveAspectRatio="none"
	>
		<path
			bind:this={pathOne}
			class="svg-path-stroke"
			d="M 500 0 L 500 3200"
			stroke-width="36"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
	</svg>
</div>

<div class="svg-path" bind:this={containerTwo} aria-hidden="true">
	<svg
		bind:this={svgTwo}
		class="svg-path-canvas"
		viewBox="0 0 1000 1200"
		fill="none"
		preserveAspectRatio="none"
	>
		<path
			bind:this={pathTwo}
			class="svg-path-stroke"
			d="M 500 0 L 500 1200"
			stroke-width="36"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
	</svg>
</div>

<style>
	.svg-path {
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

	.svg-path-canvas {
		display: block;
		width: 100%;
		height: 100%;
	}

	.svg-path-stroke {
		stroke: var(--brand-primary);
		opacity: 0.92;
		will-change: stroke-dashoffset;
	}
</style>
