<script lang="ts">
import type { App, Subscription } from "@mulverse/catalog";
import { toast } from "@mulverse/ui";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Button } from "@mulverse/ui/components/ui/button";
import { Check, Share2, X } from "@mulverse/ui/icons";
import { onMount } from "svelte";
import AppLogo from "#lib/components/app-logo.svelte";
import { resolvePublicShareOrigin } from "#lib/config/site-config.js";
import type { StoreLocale } from "#lib/i18n.js";
import { pulseMascot } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";
import {
  buildProductSharePayload,
  buildSocialShareLinks,
  copyShareText,
} from "#lib/share/product-share.js";

type Props = {
  app: App;
  selectedOffer?: Subscription;
  hasSelectedOffer: boolean;
  siteOrigin?: string;
  locale: StoreLocale;
  isPreviewMode?: boolean;
  reducedMotion?: boolean;
  open?: boolean;
};

let {
  app,
  selectedOffer,
  hasSelectedOffer,
  siteOrigin,
  locale,
  isPreviewMode = false,
  reducedMotion: _reducedMotion = false,
  open = $bindable(false),
}: Props = $props();

const dialogTitleId = $derived(`share-dialog-title-${app.slug}`);

let shareIncludeOffer = $state(true);
let copiedShareKind = $state<"link" | "message" | null>(null);
let supportsNativeShare = $state(false);
let copiedShareTimer: number | undefined;

onMount(() => {
  supportsNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";
  return () => {
    window.clearTimeout(copiedShareTimer);
  };
});

$effect(() => {
  if (open) {
    shareIncludeOffer = hasSelectedOffer;
    copiedShareKind = null;
  }
});

const sharePayload = $derived.by(() => {
  const browserOrigin =
    typeof window !== "undefined" ? window.location.origin : undefined;
  const shareOrigin = resolvePublicShareOrigin(siteOrigin, browserOrigin);
  return buildProductSharePayload({
    app,
    offer: selectedOffer,
    includeOffer: shareIncludeOffer && hasSelectedOffer,
    siteOrigin: shareOrigin,
    locale,
    isPreviewMode,
  });
});

const socialShareLinks = $derived(buildSocialShareLinks(sharePayload));

function markShareCopied(kind: "link" | "message"): void {
  copiedShareKind = kind;
  window.clearTimeout(copiedShareTimer);
  copiedShareTimer = window.setTimeout(() => {
    copiedShareKind = null;
  }, 2400);
}

async function copySharePayload(kind: "link" | "message"): Promise<void> {
  const text = kind === "link" ? sharePayload.url : sharePayload.message;
  const ok = await copyShareText(text);
  if (!ok) {
    toast.error(m.store_share_failed({}, { locale }));
    return;
  }
  markShareCopied(kind);
  toast.success(
    kind === "link"
      ? m.store_share_link_copied({}, { locale })
      : m.store_share_plan_copied({}, { locale }),
  );
}

async function triggerNativeDeviceShare(): Promise<void> {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.share !== "function"
  ) {
    return;
  }
  try {
    await navigator.share({
      title: sharePayload.title,
      text: sharePayload.caption,
      url: sharePayload.url,
    });
    open = false;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    await copySharePayload("message");
  }
}
</script>

{#if open}
	<aside
		role="presentation"
		class="absolute inset-0 z-40 flex items-center justify-center bg-background/60 p-4 sm:p-5"
		onclick={(event) => {
			if (event.target === event.currentTarget) {
				open = false;
			}
		}}
	>
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby={dialogTitleId}
			class="max-h-full w-full max-w-[26rem] overflow-y-auto rounded-[var(--radius-control)] bg-popover text-foreground shadow-lg"
		>
			<header class="flex items-center justify-between gap-3 px-4 pt-3.5 pb-2 sm:px-5">
				<span class="flex min-w-0 items-center gap-2.5">
					<AppLogo {app} {locale} size={28} framed={false} decorative />
					<h3
						id={dialogTitleId}
						dir="auto"
						class="truncate text-[14px] font-semibold text-foreground"
					>
						{sharePayload.appName}
					</h3>
				</span>
				<button
					type="button"
					class="grid size-8 shrink-0 cursor-pointer place-items-center rounded-[var(--radius-control)] text-foreground/60 transition-colors hover:bg-muted hover:text-foreground"
					aria-label={m.store_close_details({}, { locale })}
					onclick={() => {
						open = false;
					}}
				>
					<X class="size-4" />
				</button>
			</header>

			<article class="space-y-4 p-4 sm:p-5">
				<section aria-label={sharePayload.title} class="space-y-3">
					{#if sharePayload.offerName || sharePayload.priceText || sharePayload.durationText}
						<header class="space-y-1">
							{#if sharePayload.offerName}
								<p
									class="text-[13.5px] font-medium leading-snug text-foreground break-words"
									dir="auto"
								>
									{sharePayload.offerName}
								</p>
							{/if}
							{#if sharePayload.priceText || sharePayload.durationText}
								<p class="flex flex-wrap items-center gap-1.5 text-[12px] text-foreground/70 tabular-nums">
									{#if sharePayload.priceText}
										<span class="font-semibold text-foreground" dir="ltr">
											<bdi>{sharePayload.priceText}</bdi>
										</span>
									{/if}
									{#if sharePayload.compareAtText}
										<span class="text-[11px] text-foreground/45 line-through" dir="ltr">
											<bdi>{sharePayload.compareAtText}</bdi>
										</span>
									{/if}
									{#if sharePayload.savingsPercent > 0}
										<Badge variant="success" dir="ltr" class="px-1.5 py-0 text-[10px]">
											-{sharePayload.savingsPercent}%
										</Badge>
									{/if}
									{#if sharePayload.durationText}
										<span class="text-foreground/55">· {sharePayload.durationText}</span>
									{/if}
								</p>
							{/if}
						</header>
					{:else}
						<p class="text-[13px] font-medium text-foreground/70" dir="auto">
							{m.store_share_all_plans({}, { locale })}
						</p>
					{/if}

					{#if hasSelectedOffer}
						<fieldset class="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] bg-muted p-1">
							<button
								type="button"
								class={`min-h-8 cursor-pointer rounded-[var(--radius-control)] px-3 py-1 text-[11.5px] font-medium transition-colors ${
									shareIncludeOffer
										? "bg-card text-foreground shadow-xs"
										: "text-foreground/60 hover:text-foreground"
								}`}
								onclick={() => {
									shareIncludeOffer = true;
								}}
							>
								{m.store_share_plan_selected({}, { locale })}
							</button>
							<button
								type="button"
								class={`min-h-8 cursor-pointer rounded-[var(--radius-control)] px-3 py-1 text-[11.5px] font-medium transition-colors ${
									!shareIncludeOffer
										? "bg-card text-foreground shadow-xs"
										: "text-foreground/60 hover:text-foreground"
								}`}
								onclick={() => {
									shareIncludeOffer = false;
								}}
							>
								{m.store_share_all_plans({}, { locale })}
							</button>
						</fieldset>
					{/if}

					<p class="flex items-center gap-2 rounded-[var(--radius-control)] bg-muted/60 px-3 py-1.5">
						<svg
							viewBox="0 0 24 24"
							class="size-3.5 shrink-0 text-foreground/45"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
						>
							<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
							<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
						</svg>
						<span
							dir="ltr"
							title={sharePayload.displayUrl}
							class="min-w-0 flex-1 truncate font-mono text-[11.5px] text-foreground/75 select-all"
						>
							{sharePayload.displayUrl}
						</span>
						<button
							type="button"
							class={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--radius-control)] px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
								copiedShareKind === "link"
									? "bg-primary/15 text-primary"
									: "bg-card text-foreground hover:bg-secondary"
							}`}
							onclick={() => void copySharePayload("link")}
						>
							{#if copiedShareKind === "link"}
								<Check class="size-3.5" aria-hidden="true" />
								<span>{m.store_copied({}, { locale })}</span>
							{:else}
								<svg
									viewBox="0 0 24 24"
									class="size-3.5"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
									aria-hidden="true"
								>
									<rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
									<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
								</svg>
								<span>{m.store_share_copy_link({}, { locale })}</span>
							{/if}
						</button>
					</p>
				</section>

				<nav
					aria-label={m.store_share_product({}, { locale })}
					class="grid grid-cols-4 gap-2"
				>
					<a
						href={socialShareLinks.whatsapp}
						target="_blank"
						rel="noopener noreferrer"
						onclick={() => pulseMascot(240)}
						class="group flex flex-col items-center gap-1.5 py-1 text-center text-[11px] font-medium text-foreground/75 no-underline transition-colors hover:text-foreground"
					>
						<span class="grid size-10 place-items-center rounded-[var(--radius-control)] bg-[#25D366]/14 text-[#128C7E] transition-colors group-hover:bg-[#25D366]/22 dark:text-[#25D366]">
							<svg viewBox="0 0 24 24" class="size-5" fill="currentColor" aria-hidden="true">
								<path d="M12.04 2a9.9 9.9 0 0 0-8.44 15.08L2 22l5.06-1.56A9.92 9.92 0 1 0 12.04 2m5.74 14.07c-.24.68-1.42 1.29-1.97 1.37-.52.08-1.17.11-1.89-.12a17.2 17.2 0 0 1-1.72-.63c-3.03-1.31-5.01-4.38-5.16-4.58-.15-.21-1.23-1.64-1.23-3.13 0-1.48.78-2.21 1.05-2.52.27-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.07.15.12.33.02.54-.1.2-.15.33-.3.51-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.06 2.18 1.39 2.48 1.54.3.15.48.13.66-.08.18-.2.75-.87.95-1.18.2-.3.4-.25.68-.15.27.1 1.75.83 2.05.98.3.15.5.22.58.35.07.13.07.75-.17 1.43" />
							</svg>
						</span>
						<span>{m.store_share_whatsapp({}, { locale })}</span>
					</a>

					<a
						href={socialShareLinks.telegram}
						target="_blank"
						rel="noopener noreferrer"
						onclick={() => pulseMascot(240)}
						class="group flex flex-col items-center gap-1.5 py-1 text-center text-[11px] font-medium text-foreground/75 no-underline transition-colors hover:text-foreground"
					>
						<span class="grid size-10 place-items-center rounded-[var(--radius-control)] bg-[#229ED9]/14 text-[#229ED9] transition-colors group-hover:bg-[#229ED9]/22">
							<svg viewBox="0 0 24 24" class="size-5" fill="currentColor" aria-hidden="true">
								<path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
							</svg>
						</span>
						<span>{m.store_share_telegram({}, { locale })}</span>
					</a>

					<a
						href={socialShareLinks.x}
						target="_blank"
						rel="noopener noreferrer"
						onclick={() => pulseMascot(240)}
						class="group flex flex-col items-center gap-1.5 py-1 text-center text-[11px] font-medium text-foreground/75 no-underline transition-colors hover:text-foreground"
					>
						<span class="grid size-10 place-items-center rounded-[var(--radius-control)] bg-foreground/10 text-foreground transition-colors group-hover:bg-foreground/16">
							<svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true">
								<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
							</svg>
						</span>
						<span>X</span>
					</a>

					<a
						href={socialShareLinks.facebook}
						target="_blank"
						rel="noopener noreferrer"
						onclick={() => pulseMascot(240)}
						class="group flex flex-col items-center gap-1.5 py-1 text-center text-[11px] font-medium text-foreground/75 no-underline transition-colors hover:text-foreground"
					>
						<span class="grid size-10 place-items-center rounded-[var(--radius-control)] bg-[#1877F2]/14 text-[#1877F2] transition-colors group-hover:bg-[#1877F2]/22">
							<svg viewBox="0 0 24 24" class="size-5" fill="currentColor" aria-hidden="true">
								<path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95" />
							</svg>
						</span>
						<span>{m.store_share_facebook({}, { locale })}</span>
					</a>
				</nav>

				<footer class="flex flex-col gap-2 sm:flex-row">
					<Button
						variant="secondary"
						class="flex-1 cursor-pointer justify-center gap-2 text-[12.5px] font-semibold"
						onclick={() => void copySharePayload("message")}
					>
						{#if copiedShareKind === "message"}
							<Check class="size-4 text-primary" aria-hidden="true" />
							<span>{m.store_share_plan_copied({}, { locale })}</span>
						{:else}
							<svg
								viewBox="0 0 24 24"
								class="size-4 opacity-75"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								aria-hidden="true"
							>
								<rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
								<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
							</svg>
							<span>{m.store_share_copy_plan({}, { locale })}</span>
						{/if}
					</Button>

					{#if supportsNativeShare}
						<Button
							variant="default"
							class="flex-1 cursor-pointer justify-center gap-2 text-[12.5px] font-semibold"
							onclick={() => void triggerNativeDeviceShare()}
						>
							<Share2 class="size-4" aria-hidden="true" />
							<span>{m.store_share_more_apps({}, { locale })}</span>
						</Button>
					{/if}
				</footer>
			</article>
		</div>
	</aside>
{/if}
