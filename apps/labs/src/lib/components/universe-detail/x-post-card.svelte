<script lang="ts">
import type { ProjectContent } from "@mulverse/content/projects";
import ProjectLogo from "#lib/components/project-logo.svelte";

type Props = {
  project: ProjectContent;
  tagline: string;
  xPostUrl: string;
  isAr: boolean;
};

let { project, tagline, xPostUrl, isAr }: Props = $props();

const xProfileUrl = "https://x.com/mulverseco";
const hashtags = $derived(
  `#${project.id.replaceAll("-", "")} #mulverse #mulverselabs`,
);
const displayUrl = $derived(
  project.liveLink
    ? project.liveLink.replace(/^https?:\/\//, "")
    : `labs.mulverse.com/mv/${project.id}`,
);
</script>

<section class="space-y-4">
  <h2 class="font-mono text-xs tracking-[0.2em] uppercase text-muted-foreground sm:text-sm">
    {isAr ? "رؤى ونقاشات المشروع" : "PROJECT INSIGHT & DISCUSSION"}
  </h2>

  <div class="overflow-hidden rounded-2xl border border-black/10 bg-white p-5 text-[#0f1419]">
    <div class="flex items-start justify-between gap-3">
      <div class="flex items-center gap-3">
        <div class="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#0f1419] p-2 text-white">
          {#if project.logo}
            <ProjectLogo src={project.logo} alt={project.title} class="size-5 text-white" />
          {:else}
            <span class="text-xs font-semibold">M</span>
          {/if}
        </div>
        <div class="min-w-0 leading-tight">
          <div class="flex items-center gap-1.5 text-[15px] font-bold text-[#0f1419]">
            <span class="truncate">{project.title}</span>
            <svg class="size-4 shrink-0 fill-[#1d9bf0]" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34zm-11.71 4.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z" />
            </svg>
          </div>
          <div class="text-[13px] text-[#536471]">
            <span>@mulverseco</span>
            <span> · </span>
            <a
              href={xPostUrl}
              target="_blank"
              rel="noopener noreferrer"
              class="font-semibold text-[#1d9bf0] hover:underline"
            >
              {isAr ? "عرض على X" : "View on X"}
            </a>
          </div>
        </div>
      </div>

      <a
        href={xPostUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="X"
        class="text-[#0f1419] transition-opacity hover:opacity-70"
      >
        <svg class="size-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      </a>
    </div>

    <p class="mt-3 text-[15px] leading-relaxed text-[#0f1419]">
      {tagline}
    </p>

    <div class="mt-2 space-y-1 text-[14px]">
      <a
        href={project.liveLink ?? xProfileUrl}
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-1 text-[#1d9bf0] hover:underline"
      >
        <span>↳</span>
        <span>{displayUrl}</span>
      </a>
      <div class="text-[#1d9bf0]">{hashtags}</div>
    </div>

    <div class="mt-3 overflow-hidden rounded-xl border border-black/10">
      <img
        src={project.image}
        alt={project.title}
        loading="lazy"
        class="aspect-[16/9] w-full object-cover"
      />
    </div>
  </div>
</section>
