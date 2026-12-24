<script lang="ts">
import { prefersReducedMotion } from "@mulverse/ui";
import { getContext, onMount } from "svelte";
import BlurImage from "#lib/components/blur-image.svelte";
import Footer from "#lib/components/footer.svelte";
import ProjectLogo from "#lib/components/project-logo.svelte";
import ExploreMoreSection from "#lib/components/universe-detail/explore-more-section.svelte";
import ShareButtons from "#lib/components/universe-detail/share-buttons.svelte";
import XPostCard from "#lib/components/universe-detail/x-post-card.svelte";
import YggdrasilCanvas from "#lib/components/yggdrasil-tree/yggdrasil-canvas.svelte";
import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";
import { m } from "#lib/paraglide/messages.js";
import { PROJECT_COPY } from "#lib/project-copy";
import { attachSmoothScroll } from "#lib/smooth-scroll";
import {
  UNIVERSE_EXPLORER_REGISTRY,
  type UniverseExplorerEntry,
} from "#lib/universe-explorer/registry/universe-registry";
import type { PageProps } from "./$types";

let { data }: PageProps = $props();
const labs = getContext<LabsContext>(LABS_CONTEXT);

let scroller: HTMLElement | undefined;
let scrollContent: HTMLElement | undefined;
let pointerX = $state(0);
let pointerY = $state(0);
let scrollProgress = $state(0);

const project = $derived(data.project);
const universe = $derived(data.universe);
const locale = $derived(labs.locale.current);
const isAr = $derived(locale === "ar");

const localized = $derived.by(() => {
  labs.locale.current;
  const copy = PROJECT_COPY[project.id];
  const links =
    project.links?.map((link, index) => ({
      ...link,
      label: copy.linkLabels[index]?.() ?? link.label,
    })) ??
    (project.liveLink
      ? [{ href: project.liveLink, label: m.lab_view_live() }]
      : []);

  return {
    category: copy.category(),
    tagline: copy.tagline(),
    summary: copy.summary(),
    story: copy.story(),
    vision: copy.vision(),
    description: copy.description.map((fn) => fn()),
    features: copy.features.map((f) => ({
      title: f.title(),
      description: f.description(),
    })),
    links,
    media: project.media.map((item, index) => ({
      ...item,
      alt:
        copy.mediaAlt?.[index]?.() ??
        item.alt ??
        `${project.title} — ${index + 1}`,
    })),
  };
});

const heroMedia = $derived(localized.media[0]);
const galleryMedia = $derived(localized.media.slice(1));
const isPortraitMedia = (item: (typeof localized.media)[number]) =>
  item.frame === "compact" ||
  (item.aspectRatio !== undefined && item.aspectRatio < 0.85);
const primaryGalleryMedia = $derived(galleryMedia[0]);
const remainingDesktopMedia = $derived(
  galleryMedia.slice(1).filter((item) => !isPortraitMedia(item)),
);
const mobileGalleryMedia = $derived(
  galleryMedia.slice(1).filter((item) => isPortraitMedia(item)),
);
const primaryLink = $derived(localized.links[0]);

const connectedRealms = $derived(
  universe.connections
    .map((id) => UNIVERSE_EXPLORER_REGISTRY.find((entry) => entry.id === id))
    .filter((entry): entry is UniverseExplorerEntry => Boolean(entry)),
);

const universeStyle = $derived(
  `--universe-primary: ${project.primary}; --universe-secondary: ${project.secondary}; --universe-glow: ${universe.orb.palette.glow};`,
);

onMount(() => {
  if (!scroller || !scrollContent) return;
  return attachSmoothScroll(scroller, scrollContent, (scrollTop, limit) => {
    scrollProgress =
      limit > 0 ? Math.min(Math.max(scrollTop / limit, 0), 1) : 0;
  });
});

function handlePointerMove(event: PointerEvent): void {
  if (event.pointerType === "touch" || prefersReducedMotion() || !scroller) {
    return;
  }
  const rect = scroller.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  pointerX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
}

function resetPointer(): void {
  pointerX = 0;
  pointerY = 0;
}
</script>

<svelte:head>
  <title>{project.title} — MULVERSE LABS</title>
</svelte:head>

<main
  bind:this={scroller}
  onpointermove={handlePointerMove}
  onpointerleave={resetPointer}
  style={universeStyle}
  class="fixed inset-0 z-[1] overflow-x-hidden overflow-y-auto overscroll-y-none [-webkit-overflow-scrolling:touch] scrollbar-none bg-background font-sans text-foreground"
>
  <!-- Interactive Sacred Timeline Branch Backdrop -->
  {#key project.id}
    <YggdrasilCanvas
      class="fixed inset-0 z-0 opacity-80"
      mode="branch"
      accentColor={universe.orb.palette.glow}
      primaryColor={project.primary}
      secondaryColor={project.secondary}
      theme={labs.theme.resolved}
      {pointerX}
      {pointerY}
      {scrollProgress}
    />
  {/key}
  <div
    class="pointer-events-none fixed inset-0 z-[1]"
    style="background: radial-gradient(circle at 22% 45%, color-mix(in oklch, var(--universe-glow) 16%, transparent), transparent 46%), linear-gradient(to bottom, transparent, color-mix(in oklch, var(--background) 62%, transparent));"
  ></div>

  <div bind:this={scrollContent} class="relative z-10">
    <div class="w-full px-[clamp(1.25rem,4.5vw,4.75rem)]">
      <div class="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-16">
        <!-- Left Sticky Info Column -->
        <aside class="pt-28 pb-2 sm:pt-32 lg:sticky lg:top-0 lg:col-span-5 lg:flex lg:h-screen lg:flex-col lg:justify-between lg:pt-44 lg:pb-24">
          <div class="space-y-4 lg:pt-6">
            <div class="font-mono text-xs tracking-[0.2em] uppercase text-muted-foreground">
              {universe.code}
            </div>

            <div class="flex items-center gap-4">
              {#if project.logo}
                <ProjectLogo
                  src={project.logo}
                  alt={project.title}
                  class="h-10 w-auto max-w-[110px] sm:h-12"
                />
              {/if}
              <h1 class="text-[clamp(3.25rem,12vw,5rem)] leading-[0.98] font-normal tracking-tight text-foreground">
                {project.title}
              </h1>
            </div>
          </div>

          <div class="hidden space-y-5 lg:block">
            <!-- Share Buttons -->
            <ShareButtons title={project.title} {isAr} />

            <!-- Primary Pill CTA -->
            {#if primaryLink}
              <div>
                <a
                  href={primaryLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-3 rounded-full bg-foreground px-6 py-3.5 text-xs font-semibold tracking-[0.16em] uppercase text-background transition-transform hover:scale-[1.02]"
                >
                  <span class="inline-block size-1.5 rounded-full bg-background"></span>
                  <span>{primaryLink.label}</span>
                </a>
              </div>
            {/if}
          </div>
        </aside>

        <!-- Right Scrolling Editorial Feed -->
        <div class="space-y-16 pb-24 lg:col-span-7 lg:pt-44">
          {#if heroMedia}
            <div class="overflow-hidden rounded-2xl bg-foreground/[0.03]">
              {#if heroMedia.type === "video"}
                <video
                  src={heroMedia.src}
                  autoplay
                  loop
                  muted
                  playsinline
                  class="w-full object-cover"
                  style={heroMedia.aspectRatio ? `aspect-ratio: ${heroMedia.aspectRatio};` : ""}
                ></video>
              {:else}
                <BlurImage
                  src={heroMedia.src}
                  alt={heroMedia.alt}
                  loading="eager"
                  fetchpriority="high"
                  wrapperClass="w-full"
                  class="w-full object-cover"
                  style={heroMedia.aspectRatio ? `aspect-ratio: ${heroMedia.aspectRatio};` : "min-height: 220px;"}
                />
              {/if}
            </div>
          {/if}

          <!-- Mobile Primary CTA (below hero image on mobile) -->
          {#if primaryLink}
            <div class="lg:hidden">
              <a
                href={primaryLink.href}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-3 rounded-full bg-foreground px-6 py-3.5 text-xs font-semibold tracking-[0.16em] uppercase text-background transition-transform hover:scale-[1.02]"
              >
                <span class="inline-block size-1.5 rounded-full bg-background"></span>
                <span>{primaryLink.label}</span>
              </a>
            </div>
          {/if}

          <!-- Introduction -->
          <section class="space-y-4">
            <h2 class="font-mono text-xs tracking-[0.2em] uppercase text-muted-foreground sm:text-sm">
              {isAr ? "مقدمة" : "Introduction"}
            </h2>
            <p class="max-w-[58ch] text-lg leading-[1.65] text-foreground/90 sm:text-xl lg:text-[1.35rem]">
              {localized.summary}
            </p>
          </section>

          <!-- Media 1 -->
          {#if primaryGalleryMedia}
            <figure
              class={`overflow-hidden rounded-2xl bg-foreground/[0.03] ${
                isPortraitMedia(primaryGalleryMedia)
                  ? "flex flex-col items-center justify-center p-6 sm:p-10"
                  : ""
              }`}
            >
              {#if primaryGalleryMedia.type === "video"}
                <video
                  src={primaryGalleryMedia.src}
                  autoplay
                  loop
                  muted
                  playsinline
                  class={isPortraitMedia(primaryGalleryMedia)
                    ? "max-h-[68vh] w-auto rounded-xl object-contain"
                    : "w-full object-cover"}
                ></video>
              {:else}
                <BlurImage
                  src={primaryGalleryMedia.src}
                  alt={primaryGalleryMedia.alt}
                  loading="lazy"
                  wrapperClass={isPortraitMedia(primaryGalleryMedia) ? "inline-flex justify-center" : "w-full"}
                  class={isPortraitMedia(primaryGalleryMedia)
                    ? "max-h-[68vh] w-auto rounded-xl object-contain"
                    : "w-full object-cover"}
                  style={isPortraitMedia(primaryGalleryMedia) ? "" : "min-height: 200px;"}
                />
              {/if}
            </figure>
          {/if}

          <!-- The Story -->
          <section class="space-y-4">
            <h2 class="font-mono text-xs tracking-[0.2em] uppercase text-muted-foreground sm:text-sm">
              {isAr ? "القصة" : "The Story"}
            </h2>
            <p class="max-w-[58ch] text-lg leading-[1.65] text-foreground/90 sm:text-xl lg:text-[1.35rem]">
              {localized.story}
            </p>
          </section>

          <!-- Media 2 -->
          {#if remainingDesktopMedia[0]}
            <figure class="overflow-hidden rounded-2xl bg-foreground/[0.03]">
              {#if remainingDesktopMedia[0].type === "video"}
                <video
                  src={remainingDesktopMedia[0].src}
                  autoplay
                  loop
                  muted
                  playsinline
                  class="w-full object-cover"
                ></video>
              {:else}
                <BlurImage
                  src={remainingDesktopMedia[0].src}
                  alt={remainingDesktopMedia[0].alt}
                  loading="lazy"
                  wrapperClass="w-full"
                  class="w-full object-cover"
                  style="min-height: 200px;"
                />
              {/if}
            </figure>
          {/if}

          <!-- The Vision -->
          <section class="space-y-4">
            <h2 class="font-mono text-xs tracking-[0.2em] uppercase text-muted-foreground sm:text-sm">
              {isAr ? "الرؤية" : "The Vision"}
            </h2>
            <p class="max-w-[58ch] text-lg leading-[1.65] text-foreground/90 sm:text-xl lg:text-[1.35rem]">
              {localized.vision}
            </p>
          </section>

          <!-- Media 3 -->
          {#if remainingDesktopMedia[1]}
            <figure class="overflow-hidden rounded-2xl bg-foreground/[0.03]">
              {#if remainingDesktopMedia[1].type === "video"}
                <video
                  src={remainingDesktopMedia[1].src}
                  autoplay
                  loop
                  muted
                  playsinline
                  class="w-full object-cover"
                ></video>
              {:else}
                <BlurImage
                  src={remainingDesktopMedia[1].src}
                  alt={remainingDesktopMedia[1].alt}
                  loading="lazy"
                  wrapperClass="w-full"
                  class="w-full object-cover"
                  style="min-height: 200px;"
                />
              {/if}
            </figure>
          {/if}

          <!-- Capabilities -->
          {#if localized.features.length > 0}
            <section class="space-y-6">
              <h2 class="font-mono text-xs tracking-[0.2em] uppercase text-muted-foreground sm:text-sm">
                {isAr ? "القدرات والمزايا" : "Capabilities"}
              </h2>
              <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {#each localized.features as feature, index (feature.title)}
                  <div class="space-y-2">
                    <div class="font-mono text-xs text-muted-foreground">
                      {String(index + 1).padStart(2, "0")}
                    </div>
                    <h3 class="text-lg font-medium text-foreground sm:text-xl">{feature.title}</h3>
                    <p class="text-base leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                {/each}
              </div>
            </section>
          {/if}

          <!-- Remaining Desktop Gallery Visuals -->
          {#if remainingDesktopMedia.length > 2}
            <section class="space-y-8">
              {#each remainingDesktopMedia.slice(2) as mediaItem (mediaItem.src)}
                <figure class="overflow-hidden rounded-2xl bg-foreground/[0.03]">
                  {#if mediaItem.type === "video"}
                    <video
                      src={mediaItem.src}
                      autoplay
                      loop
                      muted
                      playsinline
                      class="w-full object-cover"
                    ></video>
                  {:else}
                    <BlurImage
                      src={mediaItem.src}
                      alt={mediaItem.alt}
                      loading="lazy"
                      wrapperClass="w-full"
                      class="w-full object-cover"
                      style="min-height: 200px;"
                    />
                  {/if}
                </figure>
              {/each}
            </section>
          {/if}

          <!-- Mobile Portrait Showcase Grid -->
          {#if mobileGalleryMedia.length > 0}
            <section class="space-y-5 pt-6">
              <h2 class="font-mono text-xs tracking-[0.2em] uppercase text-muted-foreground">
                {isAr ? "تجربة الهاتف المحمول" : "Mobile Experience"}
              </h2>
              <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5">
                {#each mobileGalleryMedia as mediaItem (mediaItem.src)}
                  <figure class="flex items-center justify-center overflow-hidden rounded-2xl bg-foreground/[0.03] p-3 sm:p-4">
                    {#if mediaItem.type === "video"}
                      <video
                        src={mediaItem.src}
                        autoplay
                        loop
                        muted
                        playsinline
                        class="max-h-[56vh] w-auto rounded-xl object-contain"
                      ></video>
                    {:else}
                      <BlurImage
                        src={mediaItem.src}
                        alt={mediaItem.alt}
                        loading="lazy"
                        wrapperClass="inline-flex justify-center"
                        class="max-h-[56vh] w-auto rounded-xl object-contain"
                      />
                    {/if}
                  </figure>
                {/each}
              </div>
            </section>
          {/if}

          <!-- Mobile Share Buttons -->
          <div class="flex justify-center py-2 lg:hidden">
            <ShareButtons title={project.title} {isAr} />
          </div>

          <!-- Real X Post Card (only rendered when xPostUrl is provided) -->
          {#if project.xPostUrl}
            <XPostCard {project} tagline={localized.tagline} xPostUrl={project.xPostUrl} {isAr} />
          {/if}
        </div>
      </div>
    </div>

    <ExploreMoreSection realms={connectedRealms} {isAr} />

    <div class="relative z-10">
      <Footer />
    </div>
  </div>
</main>
