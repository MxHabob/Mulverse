<script lang="ts">
import { goto } from "$app/navigation";
import { ArrowRight } from "@mulverse/ui/icons";
import { onMount } from "svelte";
import StoreFooter from "#lib/components/store-footer.svelte";
import StoreHeader from "#lib/components/store-header.svelte";
import {
  getStorePolicyDocument,
  getStorePolicyLinks,
  type StorePolicySlug,
} from "#lib/content/store-policies.js";
import {
  getStoreDirection,
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  slug: StorePolicySlug;
};

let { slug }: Props = $props();
let locale = $state<StoreLocale>(getStoreLocale());

const doc = $derived(getStorePolicyDocument(slug, locale));
const policyLinks = $derived(getStorePolicyLinks(locale));

onMount(() => {
  const updateLocale = () => {
    locale = getStoreLocale();
  };
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
  return () => {
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
  };
});
</script>

<svelte:head>
	<title>{doc.title} — {m.store_title({}, { locale })}</title>
	<meta name="description" content={doc.lead} />
	<meta property="og:title" content={`${doc.title} — ${m.store_title({}, { locale })}`} />
	<meta property="og:description" content={doc.lead} />
</svelte:head>

<div
	class="flex min-h-dvh flex-col bg-transparent text-foreground"
	lang={locale}
	dir={getStoreDirection(locale)}
>
	<StoreHeader />

	<main
		id="main-content"
		class="store-container flex-1 pb-20 pt-[calc(var(--store-header-height)+1.75rem)] sm:pt-[calc(var(--store-header-height)+2.5rem)]"
	>
		<div class="mx-auto w-full max-w-[54rem]">
			<!-- Masthead matching Order Desk -->
			<header class="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--store-hairline)] pb-4">
				<button
					type="button"
					class="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--store-surface-elevated)] px-3.5 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-[var(--store-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					onclick={() => goto("/catalog")}
				>
					<ArrowRight class="size-3.5 rotate-180 rtl:rotate-0" aria-hidden="true" />
					<span>{m.store_nav_apps({}, { locale })}</span>
				</button>

				<nav class="flex flex-wrap items-center gap-2" aria-label={m.store_footer_policies({}, { locale })}>
					{#each policyLinks as link (link.slug)}
						<a
							href={link.href}
							aria-current={link.slug === slug ? "page" : undefined}
							class={`rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
								link.slug === slug
									? "bg-foreground text-background font-semibold"
									: "text-foreground/65 hover:bg-[var(--store-surface-subtle)] hover:text-foreground"
							}`}
						>
							{link.title}
						</a>
					{/each}
				</nav>
			</header>

			<!-- Policy Header -->
			<div class="mt-8 space-y-3 border-b border-[var(--store-hairline)] pb-7">
				<p class="font-mono text-[11.5px] font-semibold tracking-[0.06em] text-foreground/55 uppercase">
					{doc.eyebrow}
				</p>
				<h1 class="text-[1.85rem] font-bold leading-tight tracking-[-0.025em] text-foreground rtl:tracking-normal sm:text-[2.35rem]">
					{doc.title}
				</h1>
				<p class="max-w-[62ch] text-[15px] leading-[1.7] text-foreground/72">
					{doc.lead}
				</p>
			</div>

			<!-- Structured Hairline Sections -->
			<div class="divide-y divide-[var(--store-hairline)]">
				{#each doc.sections as section (section.title)}
					<section class="py-6 sm:py-7">
						<h2 class="text-[16px] font-semibold tracking-[-0.01em] text-foreground rtl:tracking-normal">
							{section.title}
						</h2>
						<p class="mt-2 max-w-[66ch] text-[14px] leading-[1.75] text-foreground/74">
							{section.body}
						</p>
						{#if section.points?.length}
							<ul class="mt-3 space-y-1.5 ps-5 text-[13.5px] leading-[1.65] text-foreground/72 list-disc">
								{#each section.points as point (point)}
									<li>{point}</li>
								{/each}
							</ul>
						{/if}
					</section>
				{/each}
			</div>
		</div>
	</main>

	<StoreFooter {locale} showPlayground={false} />
</div>
