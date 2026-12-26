<script lang="ts">
import { ArrowRight } from "@mulverse/ui/icons";
import { onMount } from "svelte";
import {
  getStorePolicyDocument,
  getStorePolicyLinks,
  type StorePolicySlug,
} from "#lib/content/store-policies.js";
import {
  getLocalizedStoreHref,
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

<div
	class="flex flex-1 flex-col bg-transparent text-foreground"
	lang={locale}
	dir={getStoreDirection(locale)}
>
	<main
		id="main-content"
		class="w-full flex-1 px-[var(--layout-margin)] pb-24 pt-[calc(var(--store-header-height)+2rem)] sm:pb-32 sm:pt-[calc(var(--store-header-height)+3rem)]"
	>
		<div class="w-full max-w-[48rem] space-y-12">
			<header class="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
				<a
					href={getLocalizedStoreHref("/catalog", locale)}
					class="inline-flex items-center gap-2 text-[13.5px] font-medium text-foreground/65 no-underline transition-colors hover:text-foreground"
				>
					<ArrowRight class="size-3.5 rotate-180 rtl:rotate-0" aria-hidden="true" />
					<span>{m.store_nav_apps({}, { locale })}</span>
				</a>

				<nav class="flex flex-wrap items-center gap-x-6 gap-y-2" aria-label={m.store_footer_policies({}, { locale })}>
					{#each policyLinks as link (link.slug)}
						<a
							href={getLocalizedStoreHref(link.href, locale)}
							aria-current={link.slug === slug ? "page" : undefined}
							class={`text-[13.5px] no-underline transition-colors ${
								link.slug === slug
									? "font-semibold text-foreground underline underline-offset-4"
									: "font-medium text-foreground/55 hover:text-foreground"
							}`}
						>
							{link.title}
						</a>
					{/each}
				</nav>
			</header>

			<article class="space-y-12">
				<header class="space-y-4">
					<h1 class="text-[clamp(2rem,4vw,2.75rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-foreground rtl:tracking-normal">
						{doc.title}
					</h1>
					<p class="max-w-[60ch] text-[15.5px] leading-[1.75] text-foreground/72">
						{doc.lead}
					</p>
				</header>

				<div class="space-y-10">
					{#each doc.sections as section (section.title)}
						<section class="space-y-3">
							<h2 class="text-[17px] font-semibold tracking-[-0.015em] text-foreground rtl:tracking-normal">
								{section.title}
							</h2>
							<p class="max-w-[64ch] text-[14.5px] leading-[1.8] text-foreground/75">
								{section.body}
							</p>
							{#if section.points?.length}
								<ul class="max-w-[62ch] list-disc space-y-2 ps-5 text-[14px] leading-[1.7] text-foreground/72">
									{#each section.points as point (point)}
										<li>{point}</li>
									{/each}
								</ul>
							{/if}
						</section>
					{/each}
				</div>
			</article>
		</div>
	</main>
</div>
