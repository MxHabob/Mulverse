<script lang="ts">
import { page } from "$app/state";

type Props = {
  title: string;
  isAr: boolean;
};

let { title, isAr }: Props = $props();

const shareUrl = $derived(page.url.href);
const shareText = $derived(
  isAr
    ? `اكتشف ${title} في مختبرات مالفيرس @mulverseco`
    : `Explore ${title} at Mulverse Labs @mulverseco`,
);

const facebookHref = $derived(
  `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
);
const linkedInHref = $derived(
  `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
);
const xHref = $derived(
  `https://x.com/intent/post?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}&hashtags=mulverse,mulverselabs`,
);

function openSharePopup(event: MouseEvent, href: string): void {
  event.preventDefault();
  window.open(
    href,
    "mulverse-share",
    "noopener,noreferrer,width=600,height=520",
  );
}
</script>

<div class="flex items-center gap-2.5" aria-label={isAr ? "مشاركة المشروع" : "Share project"}>
  <a
    href={facebookHref}
    target="_blank"
    rel="noopener noreferrer"
    onclick={(e) => openSharePopup(e, facebookHref)}
    aria-label={isAr ? "مشاركة على فيسبوك" : "Share on Facebook"}
    class="inline-flex size-10 items-center justify-center rounded-full border border-foreground/25 text-foreground/85 transition-colors hover:border-foreground/60 hover:bg-foreground/[0.06] hover:text-foreground"
  >
    <svg class="size-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
    </svg>
  </a>

  <a
    href={linkedInHref}
    target="_blank"
    rel="noopener noreferrer"
    onclick={(e) => openSharePopup(e, linkedInHref)}
    aria-label={isAr ? "مشاركة على لينكدإن" : "Share on LinkedIn"}
    class="inline-flex size-10 items-center justify-center rounded-full border border-foreground/25 text-foreground/85 transition-colors hover:border-foreground/60 hover:bg-foreground/[0.06] hover:text-foreground"
  >
    <svg class="size-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
    </svg>
  </a>

  <a
    href={xHref}
    target="_blank"
    rel="noopener noreferrer"
    onclick={(e) => openSharePopup(e, xHref)}
    aria-label={isAr ? "مشاركة على إكس" : "Share on X"}
    class="inline-flex size-10 items-center justify-center rounded-full border border-foreground/25 text-foreground/85 transition-colors hover:border-foreground/60 hover:bg-foreground/[0.06] hover:text-foreground"
  >
    <svg class="size-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  </a>
</div>
