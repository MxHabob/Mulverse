<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { mulverse } from "@mulverse/content/company";
import { gsap } from "#lib/motion/gsap.js";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";

const locale = getLocale();
const numberFormat = new Intl.NumberFormat(locale);
const percentSuffix = locale === "ar" ? "٪" : "%";
const formatPercent = (percent: number): string => numberFormat.format(percent);
const formatVisiblePercent = (percent: number): string =>
  `${formatPercent(percent)}${percentSuffix}`;

type Props = {
  navigating: boolean;
  overlay?: HTMLDivElement | null;
  onProgressComplete: (immediate?: boolean) => void;
};

let {
  navigating,
  overlay = $bindable<HTMLDivElement | null>(null),
  onProgressComplete,
}: Props = $props();
let fullNameLine: HTMLSpanElement | undefined = $state();
let shortName: HTMLDivElement | undefined = $state();
let shortNameLine: HTMLSpanElement | undefined = $state();
let counter: HTMLParagraphElement | undefined = $state();
let progressTween: gsap.core.Tween | undefined;

onMount(() => {
  if (!fullNameLine || !shortName || !shortNameLine || !counter) {
    throw new Error("Loader animation elements were not mounted.");
  }

  const nameLine = fullNameLine;
  const shortNameElement = shortName;
  const shortNameText = shortNameLine;
  const progressCounter = counter;
  const setProgress = (percentage: number): void => {
    const formattedPercent = formatPercent(percentage);
    progressCounter.textContent = formatVisiblePercent(percentage);
    progressCounter.setAttribute(
      "aria-label",
      m.loader_progress({ percent: formattedPercent }),
    );
  };

  let seenIntro = false;
  try {
    seenIntro = window.sessionStorage.getItem("mulverse:intro-seen") === "1";
  } catch {
    seenIntro = false;
  }

  if (prefersReducedMotion() || seenIntro) {
    setProgress(100);
    onProgressComplete(true);
    return;
  }

  const progress = { value: 0 };
  progressTween = gsap.to(progress, {
    value: 100,
    roundProps: "value",
    snap: { value: 1 },
    duration: 1.0,
    ease: "power2.inOut",
    onUpdate: () => {
      setProgress(progress.value);
    },
    onComplete: () => {
      try {
        window.sessionStorage.setItem("mulverse:intro-seen", "1");
      } catch {}
      onProgressComplete(false);

      const counterLine = document.createElement("span");
      counterLine.textContent = progressCounter.textContent;
      progressCounter.replaceChildren(counterLine);

      gsap.to(nameLine, {
        yPercent: -120,
        duration: 0.55,
        ease: "power4.inOut",
      });
      gsap.to(shortNameElement, { opacity: 1, duration: 0.2 });
      gsap.to(shortNameText, {
        yPercent: 0,
        duration: 0.55,
        ease: "power4.inOut",
      });
      gsap.to(counterLine, {
        yPercent: -120,
        duration: 0.55,
        ease: "power4.inOut",
      });
    },
  });

  return () => progressTween?.kill();
});
</script>

<div bind:this={overlay} id="loader" class="loader-overlay" aria-live="polite">
	{#if navigating}
		<p class="name-full">{m.loading_experience()}</p>
	{:else}
		<p class="name-full">
			<span bind:this={fullNameLine} class="name-line">{mulverse.name}</span>
		</p>
		<div bind:this={shortName} class="name-short" aria-hidden="true">
			<span bind:this={shortNameLine} class="name-line">{m.company_tagline()}</span>
		</div>
		<p
			bind:this={counter}
			class="loader-counter"
			aria-label={m.loader_progress({ percent: formatPercent(0) })}
		>
			{formatVisiblePercent(0)}
		</p>
	{/if}
</div>

<style>
	.loader-overlay {
		position: fixed;
		z-index: var(--z-index-modal);
		inset: 0;
		display: grid;
		place-items: center;
		overflow: hidden;
		background: var(--canvas);
		color: var(--foreground);
	}

	.name-full,
	.name-short {
		grid-area: 1 / 1;
		margin: 0;
		overflow: hidden;
		font-size: var(--text-hero);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-heading);
		line-height: var(--leading-heading);
		text-align: center;
	}

	.name-full {
		display: inline-block;
	}

	.name-short {
		opacity: 0;
	}

	.name-line {
		position: relative;
		display: block;
	}

	.name-short .name-line {
		transform: translateY(115%);
	}

	.loader-counter {
		position: absolute;
		inset-inline-end: 0;
		bottom: 2svh;
		margin: 0;
		overflow: hidden;
		font-size: var(--text-display);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-display);
		line-height: var(--leading-display);
		font-variant-numeric: tabular-nums;
	}

	:global(.loader-counter > span) {
		position: relative;
		top: 0;
	}

	@media (max-width: 811px) {
		.name-full,
		.name-short {
			font-size: var(--text-hero);
		}

		.loader-counter {
			font-size: var(--text-display);
			line-height: var(--leading-display);
		}
	}
</style>
