<script lang="ts">
import { page } from "$app/state";
import { getContext } from "svelte";
import YggdrasilCanvas from "#lib/components/yggdrasil-tree/yggdrasil-canvas.svelte";
import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";
import { m } from "#lib/paraglide/messages.js";

const labs = getContext<LabsContext>(LABS_CONTEXT);
const is404 = $derived(page.status === 404);

const copy = $derived.by(() => {
  labs.locale.current;
  return {
    eyebrow: is404
      ? m.error_404_eyebrow()
      : m.error_500_eyebrow({ status: String(page.status || 500) }),
    title: is404 ? m.error_404_title() : m.error_500_title(),
    description: is404 ? m.error_404_description() : m.error_500_description(),
    backHome: m.error_back_home(),
    research: m.lab_research_title(),
    tryAgain: m.error_try_again(),
    pageTitle: is404 ? `${m.lab_not_found()} | MULVERSE LABS` : `${m.error_500_title()} | MULVERSE LABS`,
  };
});
</script>

<svelte:head>
  <title>{copy.pageTitle}</title>
</svelte:head>

<main
  class="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-background px-6 py-28 font-sans text-foreground"
  dir={labs.locale.current === "ar" ? "rtl" : "ltr"}
>
  <YggdrasilCanvas
    class="fixed inset-0 z-0 opacity-70"
    mode="branch"
    theme={labs.theme.resolved}
  />

  <div class="relative z-10 mx-auto flex max-w-2xl flex-col items-start gap-5">
    <p class="font-mono text-xs uppercase tracking-widest text-foreground/55">
      {copy.eyebrow}
    </p>
    <h1 class="text-4xl font-medium tracking-tight sm:text-5xl md:text-6xl">
      {copy.title}
    </h1>
    <p class="max-w-xl text-base leading-relaxed text-foreground/70">
      {copy.description}
    </p>
    <div class="mt-3 flex flex-wrap items-center gap-3">
      <a
        href="/"
        class="rounded-full bg-foreground px-6 py-2.5 text-sm font-medium text-background transition hover:opacity-85"
      >
        {copy.backHome}
      </a>
      {#if is404}
        <a
          href="/r"
          class="rounded-full border border-foreground/20 px-6 py-2.5 text-sm font-medium transition hover:border-foreground/50"
        >
          {copy.research}
        </a>
      {:else}
        <button
          type="button"
          onclick={() => window.location.reload()}
          class="rounded-full border border-foreground/20 px-6 py-2.5 text-sm font-medium transition hover:border-foreground/50"
        >
          {copy.tryAgain}
        </button>
      {/if}
    </div>
  </div>
</main>
