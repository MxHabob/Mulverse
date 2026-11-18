import * as React from "react";

type Particle = {
  x: number;
  y: number;
  size: number;
  alpha: number;
  phase: number;
  drift: number;
};

const particleCount = 1100;

export function AboutParticleField() {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;
    let lastFrameAt = 0;
    const particles: Particle[] = [];

    const gaussian = () => {
      const first = Math.max(Math.random(), 0.0001);
      return Math.sqrt(-2 * Math.log(first)) * Math.cos(Math.random() * Math.PI * 2);
    };

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      if (particles.length === 0) {
        for (let index = 0; index < particleCount; index += 1) {
          const cluster = index % 4;
          const centers = [
            [0.47, 0.39],
            [0.55, 0.49],
            [0.47, 0.61],
            [0.64, 0.44],
          ] as const;
          const center = centers[cluster] ?? centers[0];
          particles.push({
            x: center[0] + gaussian() * 0.1,
            y: center[1] + gaussian() * 0.13,
            size: Math.random() * 1.35 + 0.25,
            alpha: Math.random() * 0.56 + 0.12,
            phase: Math.random() * Math.PI * 2,
            drift: Math.random() * 0.7 + 0.2,
          });
        }
      }
    };

    const draw = (time: number) => {
      if (time - lastFrameAt < 32) {
        frame = window.requestAnimationFrame(draw);
        return;
      }
      lastFrameAt = time;

      context.clearRect(0, 0, width, height);
      const foreground = getComputedStyle(document.documentElement)
        .getPropertyValue("--foreground")
        .trim();
      context.fillStyle = foreground || "#f4f4f4";

      for (const particle of particles) {
        const shimmer = 0.72 + Math.sin(time * 0.00045 * particle.drift + particle.phase) * 0.28;
        const x = particle.x * width + pointerX * particle.drift * 8;
        const y = particle.y * height + pointerY * particle.drift * 8 + Math.sin(time * 0.00012 + particle.phase) * 4;
        context.globalAlpha = particle.alpha * shimmer;
        context.beginPath();
        context.arc(x, y, particle.size, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
      frame = window.requestAnimationFrame(draw);
    };

    const handlePointerMove = (event: PointerEvent) => {
      pointerX = event.clientX / Math.max(window.innerWidth, 1) - 0.5;
      pointerY = event.clientY / Math.max(window.innerHeight, 1) - 0.5;
    };

    resize();
    frame = window.requestAnimationFrame(draw);
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="lab-about__particles" aria-hidden="true" />;
}
