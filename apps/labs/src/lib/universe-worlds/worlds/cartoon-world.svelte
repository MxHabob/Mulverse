<script lang="ts">
import { prefersReducedMotion } from "@mulverse/ui";
import type { UniverseDefinition } from "@mulverse/universes";
import { onMount } from "svelte";
import type { LabsLocale } from "#lib/labs-context";
import { m } from "#lib/paraglide/messages.js";
import type { UniverseExplorerEntry } from "#lib/universe-explorer/registry/universe-registry";

type Props = {
  universe: UniverseExplorerEntry;
  identity: UniverseDefinition;
  locale: LabsLocale;
  connectedRealms: readonly UniverseExplorerEntry[];
};

let { universe, identity, locale, connectedRealms }: Props = $props();

const title = $derived(locale === "ar" ? universe.nameAr : universe.name);
const description = $derived(
  locale === "ar" ? universe.descriptionAr : universe.description,
);

const comicWords = $derived.by(() => {
  locale;
  return m.lab_world_cartoon_comic_words().split("|");
});
const stickerUrls = Array.from(
  { length: 13 },
  (_, index) =>
    `/universes/stickers/sticker-${String(index + 1).padStart(2, "0")}.png`,
);
let burstIndex = $state(0);
let stickerIndex = $state(0);
let burstPop = $state(false);
let stickerHost: HTMLDivElement | undefined;

function triggerComicBurst(): void {
  burstIndex = (burstIndex + 1) % comicWords.length;
  stickerIndex = (stickerIndex + 1) % stickerUrls.length;
  burstPop = true;
  window.setTimeout(() => {
    burstPop = false;
  }, 260);
}

onMount(() => {
  if (!stickerHost || prefersReducedMotion() || stickerUrls.length === 0)
    return;

  const container = stickerHost.parentElement;
  if (!container) return;

  let lastX = 0;
  let lastY = 0;
  let prevX = 0;
  let prevY = 0;
  let hasMoved = false;
  let activeIndex = 0;

  const MAX_ACTIVE = 28;
  const THRESHOLD = 48;

  const spawnSticker = (
    clientX: number,
    clientY: number,
    vx: number,
    vy: number,
    scaleFactor = 1,
  ): void => {
    if (!stickerHost) return;
    const rect = stickerHost.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    if (stickerHost.childElementCount >= MAX_ACTIVE) {
      stickerHost.firstElementChild?.remove();
    }

    const src = stickerUrls[activeIndex % stickerUrls.length];
    activeIndex += 1;
    if (!src) return;

    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.draggable = false;
    img.decoding = "async";
    img.style.position = "absolute";
    img.style.left = `${x}px`;
    img.style.top = `${y}px`;
    img.style.width = "clamp(5.5rem, 8.5vw, 9.5rem)";
    img.style.height = "clamp(5.5rem, 8.5vw, 9.5rem)";
    img.style.objectFit = "contain";
    img.style.pointerEvents = "none";
    img.style.userSelect = "none";

    const baseRot = (Math.random() - 0.5) * 34;
    const driftRot = (Math.random() - 0.5) * 28;

    stickerHost.appendChild(img);

    const anim = img.animate(
      [
        {
          transform: `translate(-50%, -50%) translate(0px, 0px) rotate(${baseRot}deg) scale(0.15)`,
          opacity: 0,
        },
        {
          transform: `translate(-50%, -50%) translate(${vx * 0.35}px, ${vy * 0.35}px) rotate(${baseRot + driftRot * 0.35}deg) scale(${scaleFactor * 1.12})`,
          opacity: 1,
          offset: 0.25,
        },
        {
          transform: `translate(-50%, -50%) translate(${vx * 0.85}px, ${vy * 0.85}px) rotate(${baseRot + driftRot * 0.85}deg) scale(${scaleFactor})`,
          opacity: 1,
          offset: 0.65,
        },
        {
          transform: `translate(-50%, -50%) translate(${vx}px, ${vy}px) rotate(${baseRot + driftRot}deg) scale(0)`,
          opacity: 0,
        },
      ],
      {
        duration: 860,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards",
      },
    );
    anim.onfinish = () => img.remove();
  };

  const handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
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

    if (Math.hypot(clientX - lastX, clientY - lastY) < THRESHOLD) return;
    lastX = clientX;
    lastY = clientY;

    const moveLen = Math.max(1, Math.hypot(dx, dy));
    const speed = Math.min(165, Math.max(60, moveLen * 4.5));
    const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.55;
    spawnSticker(
      clientX,
      clientY,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed,
    );
  };

  const handlePointerDown = (event: PointerEvent): void => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("a, button")) return;
    for (let i = 0; i < 4; i += 1) {
      const angle = (Math.PI * 2 * i) / 4 + (Math.random() - 0.5) * 0.5;
      const speed = 75 + Math.random() * 85;
      spawnSticker(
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
    container.removeEventListener("pointermove", handlePointerMove);
    container.removeEventListener("pointerdown", handlePointerDown);
    stickerHost?.replaceChildren();
  };
});
</script>

<!-- Comic Halftone & Speed-Line Atmosphere -->
<div
  class="pointer-events-none fixed inset-0 z-[1] opacity-25"
  style="background-image: radial-gradient(#000 1.4px, transparent 1.4px); background-size: 18px 18px;"
  aria-hidden="true"
></div>
<div
  bind:this={stickerHost}
  class="pointer-events-none fixed inset-0 z-[15] overflow-hidden"
  aria-hidden="true"
></div>

<!-- Hero: Classic Cartoon Title Card + Speech Bubble -->
<section
  class="relative z-10 flex min-h-[100svh] flex-col justify-end px-6 pb-[12svh] pt-28 md:px-[8vw] md:pb-[15svh]"
>
  <div class="mx-auto w-full max-w-[1400px]">
    <div class="mb-6 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onclick={triggerComicBurst}
        class={`cursor-pointer border-4 border-black bg-[#FF3B9A] px-4 py-1.5 text-sm font-black tracking-wider text-white uppercase shadow-[4px_4px_0_#000] transition-transform duration-150 hover:-translate-y-1 hover:rotate-2 active:scale-x-110 active:scale-y-90 ${
          burstPop ? "scale-125 -rotate-3" : "-rotate-2"
        }`}
      >
        {comicWords[burstIndex]} ★ {universe.code}
      </button>

      <span class="border-4 border-black bg-[#BEF264] px-3 py-1 text-xs font-black text-black uppercase shadow-[4px_4px_0_#000] rotate-1">
        {universe.metadata.category}
      </span>

      <button
        type="button"
        onclick={triggerComicBurst}
        class="cursor-pointer border-0 bg-transparent p-0 transition-transform duration-150 hover:scale-110 hover:rotate-6 active:scale-95"
        aria-label={m.lab_world_cartoon_cycle_sticker()}
      >
        <img
          src={stickerUrls[stickerIndex]}
          alt=""
          class={`h-14 w-14 object-contain drop-shadow-[4px_4px_0_#000] transition-transform duration-200 md:h-16 md:w-16 ${
            burstPop ? "scale-125 rotate-12" : ""
          }`}
        />
      </button>
    </div>

    <h1
      class="m-0 max-w-5xl text-[clamp(3.2rem,9.5vw,9rem)] leading-[0.95] font-black tracking-tight text-black uppercase drop-shadow-[6px_6px_0_#FF3B9A] rtl:tracking-normal"
      style="-webkit-text-stroke: 2px #000;"
    >
      {title}
    </h1>

    <!-- Speech Bubble -->
    <div class="relative mt-8 max-w-xl border-4 border-black bg-white p-6 text-black shadow-[8px_8px_0_#000] rounded-[28px] -rotate-1">
      <p class="m-0 text-base font-bold leading-relaxed md:text-xl">
        {description}
      </p>
      <div
        class="absolute -bottom-5 start-10 h-6 w-6 rotate-45 border-r-4 border-b-4 border-black bg-white"
        aria-hidden="true"
      ></div>
    </div>
  </div>
</section>

<!-- Comic Strip Panels: Concept & Rules -->
<section class="relative z-10 mx-auto max-w-7xl px-6 py-16 md:px-12 md:py-24">
  <div class="grid gap-8 md:grid-cols-12">
    <div class="border-4 border-black bg-[#BEF264] p-7 text-black shadow-[8px_8px_0_#000] rounded-[24px] md:col-span-7 rotate-1">
      <span class="inline-block border-2 border-black bg-white px-2.5 py-0.5 text-xs font-black uppercase">
        {m.lab_world_cartoon_premise()}
      </span>
      <h2 class="mt-4 mb-0 text-[clamp(1.8rem,4vw,3.4rem)] leading-[1.08] font-black">
        {identity.creativeConcept}
      </h2>
    </div>

    <div class="flex flex-col justify-between border-4 border-black bg-[#38BDF8] p-6 text-black shadow-[8px_8px_0_#000] rounded-[24px] md:col-span-5 -rotate-1">
      <span class="inline-block self-start border-2 border-black bg-[#FACC15] px-2.5 py-0.5 text-xs font-black uppercase">
        {m.lab_world_cartoon_physics()}
      </span>
      <ul class="my-5 flex list-none flex-col gap-3 p-0 text-sm font-bold md:text-base">
        {#each identity.designRules as rule (rule)}
          <li class="border-2 border-black bg-white px-3.5 py-2 shadow-[3px_3px_0_#000]">
            ★ {rule}
          </li>
        {/each}
      </ul>
      <div class="flex gap-2">
        <span class="h-6 flex-1 border-2 border-black bg-[#FFFBEB]"></span>
        <span class="h-6 flex-1 border-2 border-black bg-[#BEF264]"></span>
        <span class="h-6 flex-1 border-2 border-black bg-[#FF3B9A]"></span>
      </div>
    </div>
  </div>

  {#if connectedRealms.length > 0}
    <div class="mt-16">
      <h3 class="mb-6 inline-block border-4 border-black bg-[#FACC15] px-4 py-1.5 text-lg font-black text-black uppercase shadow-[5px_5px_0_#000] -rotate-1">
        {m.lab_world_cartoon_jump()}
      </h3>
      <div class="flex flex-wrap gap-4">
        {#each connectedRealms as realm (realm.id)}
          <a
            href={`/universes/${realm.id}`}
            class="inline-flex items-center gap-3 border-4 border-black bg-white px-5 py-3 text-sm font-black text-black no-underline shadow-[6px_6px_0_#000] transition-transform duration-150 hover:-translate-y-1.5 hover:bg-[#FF3B9A] hover:text-white active:scale-x-110 active:scale-y-90 rounded-[18px]"
          >
            <span
              class="inline-block size-3 rounded-full border-2 border-black"
              style={`background: ${realm.orb.palette.secondary};`}
            ></span>
            <span>{locale === "ar" ? realm.nameAr : realm.name}</span>
            <span class="rtl:-scale-x-100" aria-hidden="true">↗</span>
          </a>
        {/each}
      </div>
    </div>
  {/if}
</section>
