<script lang="ts">
import { afterNavigate } from "$app/navigation";
import { onMount } from "svelte";
import type { LayoutProps } from "./$types";
import NewsletterPopup from "#lib/components/newsletter-popup.svelte";

let { children }: LayoutProps = $props();
let newsletterVisible = $state(false);
let newsletterDismissed = false;

afterNavigate(() => {
  newsletterVisible = false;
});

onMount(() => {
  const handleScroll = (event: Event) => {
    if (newsletterDismissed) return;
    const target = event.target;
    const scrollTop =
      target instanceof HTMLElement
        ? target.scrollTop
        : window.scrollY || document.documentElement.scrollTop || 0;
    newsletterVisible = scrollTop > 160;
  };

  document.addEventListener("scroll", handleScroll, {
    capture: true,
    passive: true,
  });

  return () => {
    document.removeEventListener("scroll", handleScroll, { capture: true });
  };
});
</script>

{@render children()}

<NewsletterPopup
  visible={newsletterVisible}
  onClose={() => {
    newsletterDismissed = true;
    newsletterVisible = false;
  }}
/>
