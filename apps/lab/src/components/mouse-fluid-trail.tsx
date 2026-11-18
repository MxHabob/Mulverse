import * as React from "react";

const TRAIL_LENGTH = 10;
const TRAIL_LIFETIME = 850;

type TrailPoint = {
  x: number;
  y: number;
  time: number;
  strength: number;
};

export function MouseFluidTrail() {
  const svgRef = React.useRef<SVGSVGElement>(null);
  const circlesRef = React.useRef<(SVGCircleElement | null)[]>([]);
  const pointsRef = React.useRef<TrailPoint[]>([]);
  const lastPointerRef = React.useRef<{ x: number; y: number } | null>(null);
  const [reducedMotion, setReducedMotion] = React.useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  React.useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(query.matches);
    query.addEventListener("change", updatePreference);
    return () => query.removeEventListener("change", updatePreference);
  }, []);

  React.useEffect(() => {
    const svg = svgRef.current;
    if (!svg || reducedMotion) {
      pointsRef.current = [];
      lastPointerRef.current = null;
      circlesRef.current.forEach((circle) => {
        circle?.setAttribute("opacity", "0");
      });
      return;
    }

    let frameId = 0;
    const updateViewBox = () => svg.setAttribute("viewBox", `0 0 ${window.innerWidth} ${window.innerHeight}`);
    const handlePointerMove = (event: PointerEvent) => {
      const current = { x: event.clientX, y: event.clientY };
      const previous = lastPointerRef.current;

      if (!previous) {
        pointsRef.current.unshift({ ...current, time: performance.now(), strength: 0.4 });
      } else {
        const distance = Math.hypot(current.x - previous.x, current.y - previous.y);
        const steps = Math.max(1, Math.min(8, Math.ceil(distance / 20)));

        for (let step = 1; step <= steps; step += 1) {
          const progress = step / steps;
          pointsRef.current.unshift({
            x: previous.x + (current.x - previous.x) * progress,
            y: previous.y + (current.y - previous.y) * progress,
            time: performance.now() - ((steps - step) * 8),
            strength: Math.min(distance / 100, 1),
          });
        }
      }

      pointsRef.current = pointsRef.current.slice(0, TRAIL_LENGTH);
      lastPointerRef.current = current;
      if (!frameId) {
        frameId = requestAnimationFrame(renderTrail);
      }
    };

    const renderTrail = () => {
      const now = performance.now();
      pointsRef.current = pointsRef.current.filter((point) => now - point.time < TRAIL_LIFETIME);

      circlesRef.current.forEach((circle, index) => {
        if (!circle) return;

        const point = pointsRef.current[index];
        if (!point) {
          circle.setAttribute("opacity", "0");
          return;
        }

        const age = Math.max(0, (now - point.time) / TRAIL_LIFETIME);
        circle.setAttribute("cx", String(point.x));
        circle.setAttribute("cy", String(point.y));
        circle.setAttribute("r", String(12 + point.strength * 12));
        circle.setAttribute("opacity", String((1 - age) ** 2 * 0.9));
      });

      frameId = 0;
      if (pointsRef.current.length > 0) {
        frameId = requestAnimationFrame(renderTrail);
      }
    };

    updateViewBox();
    window.addEventListener("resize", updateViewBox);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", updateViewBox);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, [reducedMotion]);

  return (
    <svg ref={svgRef} className="lab-fluid-trail" aria-hidden="true" focusable="false">
      <defs>
        <filter id="lab-fluid-trail-filter" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" />
        </filter>
      </defs>
      <g filter="url(#lab-fluid-trail-filter)" fill="#8bdcff">
        {Array.from({ length: TRAIL_LENGTH }, (_, index) => (
          <circle
            key={index}
            ref={(circle) => {
              circlesRef.current[index] = circle;
            }}
            cx="0"
            cy="0"
            r="12"
            opacity="0"
          />
        ))}
      </g>
    </svg>
  );
}
