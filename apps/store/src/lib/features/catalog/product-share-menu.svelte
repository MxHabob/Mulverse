<script lang="ts">
import { page } from "$app/state";
import type { App, Subscription } from "@mulverse/catalog";
import { toast } from "@mulverse/ui";
import { Button } from "@mulverse/ui/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@mulverse/ui/components/ui/popover";
import { Check, Share2 } from "@mulverse/ui/icons";
import { onMount } from "svelte";
import { resolvePublicShareOrigin } from "#lib/config/site-config.js";
import { getStoreDirection, type StoreLocale } from "#lib/i18n.js";
import { pulseMascot } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";
import {
  buildProductSharePayload,
  buildSocialShareLinks,
  copyShareText,
} from "#lib/share/product-share.js";

type Props = {
  app: App;
  offer?: Subscription;
  isPreviewMode?: boolean;
  locale: StoreLocale;
  open?: boolean;
  directNativeShare?: boolean;
  triggerClass?: string;
};

let {
  app,
  offer,
  isPreviewMode = false,
  locale,
  open = $bindable(false),
  directNativeShare = false,
  triggerClass = "",
}: Props = $props();

let copiedKind = $state<"link" | "message" | null>(null);
let supportsNativeShare = $state(false);
let copiedTimer: number | undefined;

onMount(() => {
  supportsNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";
  return () => {
    window.clearTimeout(copiedTimer);
  };
});

$effect(() => {
  if (!open) {
    copiedKind = null;
  }
});

const direction = $derived(getStoreDirection(locale));

const sharePayload = $derived.by(() => {
  const browserOrigin =
    typeof window !== "undefined" ? window.location.origin : undefined;
  const shareOrigin = resolvePublicShareOrigin(
    page.data.siteOrigin as string | undefined,
    browserOrigin,
  );
  return buildProductSharePayload({
    app,
    offer,
    includeOffer: Boolean(offer),
    siteOrigin: shareOrigin,
    locale,
    isPreviewMode,
  });
});

const socialLinks = $derived(buildSocialShareLinks(sharePayload));

function markCopied(kind: "link" | "message"): void {
  copiedKind = kind;
  window.clearTimeout(copiedTimer);
  copiedTimer = window.setTimeout(() => {
    copiedKind = null;
  }, 1800);
}

async function copyPayload(kind: "link" | "message"): Promise<void> {
  const text = kind === "link" ? sharePayload.url : sharePayload.message;
  const ok = await copyShareText(text);
  if (!ok) {
    toast.error(m.store_share_failed({}, { locale }));
    return;
  }
  markCopied(kind);
  pulseMascot(220);
  toast.success(
    kind === "link"
      ? m.store_share_link_copied({}, { locale })
      : locale === "ar"
        ? "تم نسخ التفاصيل والرابط"
        : "Details and link copied",
  );
}

async function triggerNativeShare(fallbackToPopover = false): Promise<void> {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    if (fallbackToPopover) {
      supportsNativeShare = false;
      open = true;
    } else {
      await copyPayload("message");
    }
    return;
  }
  try {
    await navigator.share({
      title: sharePayload.title,
      text: sharePayload.caption,
      url: sharePayload.url,
    });
    pulseMascot(240);
    open = false;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    if (fallbackToPopover) {
      supportsNativeShare = false;
      open = true;
    } else {
      await copyPayload("message");
    }
  }
}

function handleChannelClick(): void {
  pulseMascot(220);
  open = false;
}
</script>

{#if directNativeShare && supportsNativeShare}
	<Button
		variant="ghost"
		size="icon-sm"
		aria-label={m.store_share_product({}, { locale })}
		class={`cursor-pointer text-foreground/68 transition-all hover:bg-secondary hover:text-foreground active:scale-95 ${triggerClass}`}
		onclick={() => void triggerNativeShare(true)}
	>
		<Share2 class="size-4" aria-hidden="true" />
	</Button>
{:else}
	<Popover bind:open>
		<PopoverTrigger>
			{#snippet child({ props })}
				<Button
					{...props}
					variant="ghost"
					size="icon-sm"
					aria-label={m.store_share_product({}, { locale })}
					class={`cursor-pointer transition-all active:scale-95 ${
						open
							? "bg-secondary text-foreground"
							: "text-foreground/68 hover:bg-secondary hover:text-foreground"
					} ${triggerClass}`}
				>
					<Share2 class="size-4" aria-hidden="true" />
				</Button>
			{/snippet}
		</PopoverTrigger>

		<PopoverContent
			portalProps={{ disabled: true }}
			trapFocus={false}
			dir={direction}
			side="bottom"
			align="end"
			sideOffset={8}
			collisionPadding={12}
			class="z-[calc(var(--z-index-modal)+5)] w-[min(20.5rem,calc(100vw-2rem))] gap-0 rounded-xl border border-border bg-popover p-3.5 text-popover-foreground shadow-lg ring-0"
		>
			<!-- Clean Header -->
			<div class="flex items-baseline justify-between gap-2">
				<span class="text-[13px] font-semibold tracking-[-0.01em] text-foreground rtl:tracking-normal">
					{locale === "ar" ? "مشاركة" : "Share"}
				</span>
				<span class="min-w-0 truncate text-[11px] text-foreground/55" dir="auto">
					{sharePayload.title}
				</span>
			</div>

			<!-- Primary Copy-Link Pill (Global Standard) -->
			<div class="mt-2.5 flex items-center gap-1.5 rounded-lg border border-border/80 bg-muted/45 p-1 ps-2.5">
				<span
					dir="ltr"
					class="min-w-0 flex-1 truncate font-mono text-[11px] text-foreground/72 select-all"
				>
					{sharePayload.displayUrl}
				</span>
				<button
					type="button"
					class="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-md bg-foreground px-2.5 text-[11.5px] font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					onclick={() => void copyPayload("link")}
				>
					{#if copiedKind === "link"}
						<Check class="size-3 stroke-[2.5]" aria-hidden="true" />
						<span>{locale === "ar" ? "تم" : "Copied"}</span>
					{:else}
						<span>{locale === "ar" ? "نسخ" : "Copy"}</span>
					{/if}
				</button>
			</div>

			<!-- Quick Share Channels (Labeled Monochrome Circles) -->
			<div class="mt-3.5 grid grid-cols-5 gap-1">
				<a
					href={socialLinks.whatsapp}
					target="_blank"
					rel="noopener noreferrer"
					aria-label={locale === "ar" ? "مشاركة عبر واتساب" : "Share via WhatsApp"}
					onclick={handleChannelClick}
					class="group flex flex-col items-center gap-1.5 text-center no-underline focus-visible:outline-none"
				>
					<span class="grid size-9 place-items-center rounded-full border border-border/75 bg-card text-foreground/80 transition-colors group-hover:border-foreground group-hover:bg-foreground group-hover:text-background group-focus-visible:border-foreground group-focus-visible:ring-2 group-focus-visible:ring-ring">
						<svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true">
							<path d="M12.04 2a9.9 9.9 0 0 0-8.44 15.08L2 22l5.06-1.56A9.92 9.92 0 1 0 12.04 2m5.74 14.07c-.24.68-1.42 1.29-1.97 1.37-.52.08-1.17.11-1.89-.12a17.2 17.2 0 0 1-1.72-.63c-3.03-1.31-5.01-4.38-5.16-4.58-.15-.21-1.23-1.64-1.23-3.13 0-1.48.78-2.21 1.05-2.52.27-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.07.15.12.33.02.54-.1.2-.15.33-.3.51-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.06 2.18 1.39 2.48 1.54.3.15.48.13.66-.08.18-.2.75-.87.95-1.18.2-.3.4-.25.68-.15.27.1 1.75.83 2.05.98.3.15.5.22.58.35.07.13.07.75-.17 1.43" />
						</svg>
					</span>
					<span class="text-[10.5px] font-medium whitespace-nowrap text-foreground/68 group-hover:text-foreground">
						{locale === "ar" ? "واتساب" : "WhatsApp"}
					</span>
				</a>

				<a
					href={socialLinks.telegram}
					target="_blank"
					rel="noopener noreferrer"
					aria-label={locale === "ar" ? "مشاركة عبر تيليجرام" : "Share via Telegram"}
					onclick={handleChannelClick}
					class="group flex flex-col items-center gap-1.5 text-center no-underline focus-visible:outline-none"
				>
					<span class="grid size-9 place-items-center rounded-full border border-border/75 bg-card text-foreground/80 transition-colors group-hover:border-foreground group-hover:bg-foreground group-hover:text-background group-focus-visible:border-foreground group-focus-visible:ring-2 group-focus-visible:ring-ring">
						<svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true">
							<path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
						</svg>
					</span>
					<span class="text-[10.5px] font-medium whitespace-nowrap text-foreground/68 group-hover:text-foreground">
						{locale === "ar" ? "تيليجرام" : "Telegram"}
					</span>
				</a>

				<a
					href={socialLinks.x}
					target="_blank"
					rel="noopener noreferrer"
					aria-label={locale === "ar" ? "مشاركة عبر X" : "Share via X"}
					onclick={handleChannelClick}
					class="group flex flex-col items-center gap-1.5 text-center no-underline focus-visible:outline-none"
				>
					<span class="grid size-9 place-items-center rounded-full border border-border/75 bg-card text-foreground/80 transition-colors group-hover:border-foreground group-hover:bg-foreground group-hover:text-background group-focus-visible:border-foreground group-focus-visible:ring-2 group-focus-visible:ring-ring">
						<svg viewBox="0 0 24 24" class="size-3.5" fill="currentColor" aria-hidden="true">
							<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
						</svg>
					</span>
					<span class="text-[10.5px] font-medium whitespace-nowrap text-foreground/68 group-hover:text-foreground">
						X
					</span>
				</a>

				<a
					href={socialLinks.facebook}
					target="_blank"
					rel="noopener noreferrer"
					aria-label={locale === "ar" ? "مشاركة عبر فيسبوك" : "Share via Facebook"}
					onclick={handleChannelClick}
					class="group flex flex-col items-center gap-1.5 text-center no-underline focus-visible:outline-none"
				>
					<span class="grid size-9 place-items-center rounded-full border border-border/75 bg-card text-foreground/80 transition-colors group-hover:border-foreground group-hover:bg-foreground group-hover:text-background group-focus-visible:border-foreground group-focus-visible:ring-2 group-focus-visible:ring-ring">
						<svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true">
							<path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95" />
						</svg>
					</span>
					<span class="text-[10.5px] font-medium whitespace-nowrap text-foreground/68 group-hover:text-foreground">
						{locale === "ar" ? "فيسبوك" : "Facebook"}
					</span>
				</a>

				<a
					href={socialLinks.email}
					aria-label={locale === "ar" ? "مشاركة عبر البريد الإلكتروني" : "Share via Email"}
					onclick={handleChannelClick}
					class="group flex flex-col items-center gap-1.5 text-center no-underline focus-visible:outline-none"
				>
					<span class="grid size-9 place-items-center rounded-full border border-border/75 bg-card text-foreground/80 transition-colors group-hover:border-foreground group-hover:bg-foreground group-hover:text-background group-focus-visible:border-foreground group-focus-visible:ring-2 group-focus-visible:ring-ring">
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="size-4" aria-hidden="true">
							<rect width="20" height="16" x="2" y="4" rx="2" />
							<path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
						</svg>
					</span>
					<span class="text-[10.5px] font-medium whitespace-nowrap text-foreground/68 group-hover:text-foreground">
						{locale === "ar" ? "بريد" : "Email"}
					</span>
				</a>
			</div>

			<!-- Secondary Footer Actions: Copy with details + OS Native Share (when available) -->
			<div class="mt-3 flex items-center gap-1.5 border-t border-border/60 pt-2.5">
				<button
					type="button"
					class="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border/70 bg-transparent px-2.5 text-[11.5px] font-medium text-foreground/82 transition-colors hover:border-border hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					onclick={() => void copyPayload("message")}
				>
					{#if copiedKind === "message"}
						<Check class="size-3.5 text-primary" aria-hidden="true" />
						<span class="text-primary">{locale === "ar" ? "تم النسخ" : "Copied"}</span>
					{:else}
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="size-3.5 opacity-75" aria-hidden="true">
							<rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
							<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
						</svg>
						<span>{locale === "ar" ? "نسخ مع التفاصيل" : "Copy details"}</span>
					{/if}
				</button>

				{#if supportsNativeShare}
					<button
						type="button"
						class="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border/70 bg-transparent px-2.5 text-[11.5px] font-medium text-foreground/82 transition-colors hover:border-border hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
						onclick={() => void triggerNativeShare(false)}
					>
						<Share2 class="size-3.5 opacity-75" aria-hidden="true" />
						<span>{locale === "ar" ? "المزيد" : "More"}</span>
					</button>
				{/if}
			</div>
		</PopoverContent>
	</Popover>
{/if}
