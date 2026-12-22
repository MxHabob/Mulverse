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
  triggerClass?: string;
};

let {
  app,
  offer,
  isPreviewMode = false,
  locale,
  open = $bindable(false),
  triggerClass = "",
}: Props = $props();

let includeOffer = $state(true);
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
    return;
  }
  includeOffer = Boolean(offer);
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
    includeOffer: includeOffer && Boolean(offer),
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
        ? "تم نسخ تفاصيل الباقة والرابط"
        : "Plan details and link copied",
  );
}

async function triggerNativeShare(): Promise<void> {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    await copyPayload("message");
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
    await copyPayload("message");
  }
}

function handleChannelClick(): void {
  pulseMascot(220);
  open = false;
}
</script>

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
						? "bg-muted text-foreground"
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
		sideOffset={6}
		collisionPadding={12}
		class="z-[calc(var(--z-index-modal)+5)] w-[min(17.5rem,calc(100vw-2rem))] gap-0 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg ring-1 ring-foreground/10"
	>
		{#if offer}
			<div class="mb-1 grid grid-cols-2 gap-0.5 rounded-lg bg-muted/70 p-0.5 text-[11.5px]">
				<button
					type="button"
					class={`cursor-pointer rounded-md px-2 py-1 font-medium transition-colors ${
						includeOffer
							? "bg-popover text-foreground shadow-xs"
							: "text-foreground/60 hover:text-foreground"
					}`}
					onclick={() => {
						includeOffer = true;
					}}
				>
					{locale === "ar" ? "الباقة الحالية" : "Selected plan"}
				</button>
				<button
					type="button"
					class={`cursor-pointer rounded-md px-2 py-1 font-medium transition-colors ${
						!includeOffer
							? "bg-popover text-foreground shadow-xs"
							: "text-foreground/60 hover:text-foreground"
					}`}
					onclick={() => {
						includeOffer = false;
					}}
				>
					{locale === "ar" ? "كل الباقات" : "All plans"}
				</button>
			</div>
		{/if}

		<div class="flex flex-col gap-0.5">
			{#if supportsNativeShare}
				<button
					type="button"
					class="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
					onclick={() => void triggerNativeShare()}
				>
					<span class="flex items-center gap-2">
						<Share2 class="size-3.5 shrink-0 text-foreground/70" aria-hidden="true" />
						<span>{locale === "ar" ? "مشاركة عبر تطبيقات الجهاز..." : "Share via apps..."}</span>
					</span>
				</button>
			{/if}

			<button
				type="button"
				class="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
				onclick={() => void copyPayload("link")}
			>
				<span class="flex items-center gap-2">
					{#if copiedKind === "link"}
						<Check class="size-3.5 shrink-0 text-primary" aria-hidden="true" />
						<span class="text-primary">{locale === "ar" ? "تم نسخ الرابط" : "Link copied"}</span>
					{:else}
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-3.5 shrink-0 text-foreground/70" aria-hidden="true">
							<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
							<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
						</svg>
						<span>{locale === "ar" ? "نسخ الرابط" : "Copy link"}</span>
					{/if}
				</span>
			</button>

			<button
				type="button"
				class="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
				onclick={() => void copyPayload("message")}
			>
				<span class="flex items-center gap-2">
					{#if copiedKind === "message"}
						<Check class="size-3.5 shrink-0 text-primary" aria-hidden="true" />
						<span class="text-primary">{locale === "ar" ? "تم نسخ التفاصيل والرابط" : "Copied plan & link"}</span>
					{:else}
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-3.5 shrink-0 text-foreground/70" aria-hidden="true">
							<rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
							<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
						</svg>
						<span>{locale === "ar" ? "نسخ التفاصيل والرابط" : "Copy details & link"}</span>
					{/if}
				</span>
			</button>
		</div>

		<div class="mt-1 border-t border-border/60 pt-1.5">
			<div class="grid grid-cols-5 gap-1">
				<a
					href={socialLinks.whatsapp}
					target="_blank"
					rel="noopener noreferrer"
					title={locale === "ar" ? "واتساب" : "WhatsApp"}
					aria-label={locale === "ar" ? "مشاركة عبر واتساب" : "Share via WhatsApp"}
					onclick={handleChannelClick}
					class="grid h-8 w-full place-items-center rounded-lg text-foreground/68 transition-colors hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:outline-none"
				>
					<svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true">
						<path d="M12.04 2a9.9 9.9 0 0 0-8.44 15.08L2 22l5.06-1.56A9.92 9.92 0 1 0 12.04 2m5.74 14.07c-.24.68-1.42 1.29-1.97 1.37-.52.08-1.17.11-1.89-.12a17.2 17.2 0 0 1-1.72-.63c-3.03-1.31-5.01-4.38-5.16-4.58-.15-.21-1.23-1.64-1.23-3.13 0-1.48.78-2.21 1.05-2.52.27-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.07.15.12.33.02.54-.1.2-.15.33-.3.51-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.06 2.18 1.39 2.48 1.54.3.15.48.13.66-.08.18-.2.75-.87.95-1.18.2-.3.4-.25.68-.15.27.1 1.75.83 2.05.98.3.15.5.22.58.35.07.13.07.75-.17 1.43" />
					</svg>
				</a>

				<a
					href={socialLinks.telegram}
					target="_blank"
					rel="noopener noreferrer"
					title={locale === "ar" ? "تيليجرام" : "Telegram"}
					aria-label={locale === "ar" ? "مشاركة عبر تيليجرام" : "Share via Telegram"}
					onclick={handleChannelClick}
					class="grid h-8 w-full place-items-center rounded-lg text-foreground/68 transition-colors hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:outline-none"
				>
					<svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true">
						<path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
					</svg>
				</a>

				<a
					href={socialLinks.x}
					target="_blank"
					rel="noopener noreferrer"
					title="X"
					aria-label={locale === "ar" ? "مشاركة عبر X" : "Share via X"}
					onclick={handleChannelClick}
					class="grid h-8 w-full place-items-center rounded-lg text-foreground/68 transition-colors hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:outline-none"
				>
					<svg viewBox="0 0 24 24" class="size-3.5" fill="currentColor" aria-hidden="true">
						<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
					</svg>
				</a>

				<a
					href={socialLinks.facebook}
					target="_blank"
					rel="noopener noreferrer"
					title={locale === "ar" ? "فيسبوك" : "Facebook"}
					aria-label={locale === "ar" ? "مشاركة عبر فيسبوك" : "Share via Facebook"}
					onclick={handleChannelClick}
					class="grid h-8 w-full place-items-center rounded-lg text-foreground/68 transition-colors hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:outline-none"
				>
					<svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true">
						<path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95" />
					</svg>
				</a>

				<a
					href={socialLinks.email}
					title={locale === "ar" ? "البريد الإلكتروني" : "Email"}
					aria-label={locale === "ar" ? "مشاركة عبر البريد الإلكتروني" : "Share via Email"}
					onclick={handleChannelClick}
					class="grid h-8 w-full place-items-center rounded-lg text-foreground/68 transition-colors hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:outline-none"
				>
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-4" aria-hidden="true">
						<rect width="20" height="16" x="2" y="4" rx="2" />
						<path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
					</svg>
				</a>
			</div>
		</div>
	</PopoverContent>
</Popover>
