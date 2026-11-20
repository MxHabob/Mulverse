import * as React from "react";

export type FaceExpression = "neutral" | "happy" | "surprised";

type InteractiveFaceProps = {
  expression?: FaceExpression;
  className?: string;
};

export function InteractiveFace({ expression = "neutral", className }: InteractiveFaceProps) {
  const faceRef = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    const resetGaze = () => {
      faceRef.current?.style.removeProperty("--look-x");
      faceRef.current?.style.removeProperty("--look-y");
    };

    const handlePointerMove = (event: PointerEvent) => {
      const face = faceRef.current;
      if (event.pointerType === "touch" || !face) return;

      const bounds = face.getBoundingClientRect();
      const deltaX = event.clientX - (bounds.left + bounds.width / 2);
      const deltaY = event.clientY - (bounds.top + bounds.height / 2);
      const distance = Math.hypot(deltaX, deltaY);
      const strength = Math.min(distance / Math.hypot(window.innerWidth, window.innerHeight), 1);

      face.style.setProperty("--look-x", `${(deltaX / (distance || 1)) * strength * 4}px`);
      face.style.setProperty("--look-y", `${(deltaY / (distance || 1)) * strength * 4}px`);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", resetGaze);
    window.addEventListener("blur", resetGaze);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", resetGaze);
      window.removeEventListener("blur", resetGaze);
    };
  }, []);

  return (
    <span
      ref={faceRef}
      className={`interactive-face interactive-face--${expression}${className ? ` ${className}` : ""}`}
      aria-hidden="true"
    >
      <span className="interactive-face__eye interactive-face__eye--left" />
      <span className="interactive-face__eye interactive-face__eye--right" />
      <span className="interactive-face__mouth" />
    </span>
  );
}
