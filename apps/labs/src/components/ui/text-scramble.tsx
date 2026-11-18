import * as React from "react";

type TextScrambleProps = {
  text: string;
  active?: boolean;
  className?: string;
  duration?: number;
  delay?: number;
};

type AnimatedText = {
  source: string;
  value: string;
};

export function TextScramble({
  text,
  active = true,
  className,
  duration = 760,
  delay = 0,
}: TextScrambleProps) {
  const [animatedText, setAnimatedText] = React.useState<AnimatedText | null>(null);

  React.useEffect(() => {
    const motionIsForced = document.documentElement.dataset.motion === "always";
    const reduceMotion =
      !motionIsForced && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    if (!active || reduceMotion || duration <= 0) return;

    const characters = Array.from(text);
    const alphabet = characters.filter((character) => character.trim().length > 0);
    if (alphabet.length === 0) return;

    const startAt = performance.now() + Math.max(delay, 0);
    let frame = 0;

    const render = (now: number) => {
      if (now < startAt) {
        frame = window.requestAnimationFrame(render);
        return;
      }

      const progress = Math.min((now - startAt) / duration, 1);
      const settledCount = Math.floor(progress * characters.length);
      const cycle = Math.floor(now / 38);
      const value = characters
        .map((character, index) => {
          if (character.trim().length === 0 || index < settledCount || progress >= 1) {
            return character;
          }
          return alphabet[(cycle + index * 7) % alphabet.length] ?? character;
        })
        .join("");

      setAnimatedText({ source: text, value });
      if (progress < 1) frame = window.requestAnimationFrame(render);
    };

    frame = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(frame);
  }, [active, delay, duration, text]);

  const displayText = active && animatedText?.source === text ? animatedText.value : text;

  return (
    <span className={className}>
      <span aria-hidden="true">{displayText}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
