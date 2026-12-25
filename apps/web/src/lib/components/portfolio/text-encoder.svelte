<script lang="ts">
import { prefersReducedMotion } from "@mulverse/ui";

type Props = {
  text: string;
  active?: boolean;
  class?: string;
  duration?: number;
  delay?: number;
};

let {
  text,
  active = true,
  class: className,
  duration = 760,
  delay = 0,
}: Props = $props();
let encodedText = $state<string | undefined>();

$effect(() => {
  const target = text ?? "";
  if (!active || prefersReducedMotion()) {
    encodedText = target;
    return;
  }

  const isArabic = /[\u0600-\u06ff]/u.test(target);
  const characters = Array.from(target);
  const alphabet = characters.filter(
    (character) => character.trim().length > 0,
  );
  if (!alphabet.length) {
    encodedText = target;
    return;
  }

  const startAt = performance.now() + delay;
  let frame = 0;
  const render = (now: number): void => {
    if (now < startAt) {
      frame = window.requestAnimationFrame(render);
      return;
    }

    const progress = Math.min((now - startAt) / duration, 1);
    const settledCount = Math.max(1, Math.floor(progress * characters.length));
    if (isArabic) {
      encodedText =
        progress >= 1 ? target : characters.slice(0, settledCount).join("");
    } else {
      const cycle = Math.floor(now / 38);
      encodedText = characters
        .map((character, index) => {
          if (
            character.trim().length === 0 ||
            index < settledCount ||
            progress >= 1
          ) {
            return character;
          }
          return alphabet[(cycle + index * 7) % alphabet.length] ?? character;
        })
        .join("");
    }

    if (progress < 1) frame = window.requestAnimationFrame(render);
    else encodedText = target;
  };

  frame = window.requestAnimationFrame(render);
  return () => window.cancelAnimationFrame(frame);
});
</script>

<span class={className}>
	<span aria-hidden="true">{encodedText ?? text}</span>
	<span class="screen-reader-only">{text}</span>
</span>

<style>
	.screen-reader-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		clip-path: inset(50%);
	}
</style>
