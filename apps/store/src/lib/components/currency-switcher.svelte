<script lang="ts">
import { invalidateAll } from "$app/navigation";
import { page } from "$app/state";
import { onMount } from "svelte";
import {
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import { pulseMascot } from "#lib/mascot.svelte.js";

type DisplayCurrency = "YER" | "SAR" | "USD";

const CURRENCIES: Array<{
  code: DisplayCurrency;
  ar: string;
  en: string;
  titleAr: string;
  titleEn: string;
}> = [
  { code: "YER", ar: "ر.ي", en: "YER", titleAr: "ريال يمني (ر.ي)", titleEn: "Yemeni Rial (YER)" },
  { code: "SAR", ar: "ر.س", en: "SAR", titleAr: "ريال سعودي (ر.س)", titleEn: "Saudi Riyal (SAR)" },
  { code: "USD", ar: "$", en: "USD", titleAr: "دولار أمريكي ($)", titleEn: "US Dollar (USD)" },
];

let locale = $state<StoreLocale>(getStoreLocale());
let switching = $state(false);
let optimisticCurrency = $state<DisplayCurrency | null>(null);

const activeCurrency = $derived.by<DisplayCurrency>(() => {
  if (optimisticCurrency) return optimisticCurrency;
  const serverCur = String(page.data.visitorCurrency ?? "YER").toUpperCase();
  if (serverCur === "SAR" || serverCur === "USD" || serverCur === "YER") {
    return serverCur;
  }
  return "YER";
});

async function selectCurrency(next: DisplayCurrency): Promise<void> {
  if (next === activeCurrency || switching) return;
  switching = true;
  optimisticCurrency = next;
  pulseMascot(360);
  try {
    document.cookie = `mulverse_currency=${encodeURIComponent(next)}; Path=/; Max-Age=31536000; SameSite=Lax`;
    await invalidateAll();
  } finally {
    optimisticCurrency = null;
    switching = false;
  }
}

onMount(() => {
  const updateLocale = () => {
    locale = getStoreLocale();
  };
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
  return () =>
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
});
</script>

<div
	role="group"
	aria-label={locale === "ar" ? "العملة المعروضة" : "Display currency"}
	class="inline-flex items-center rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)]/85 p-0.5 backdrop-blur-sm"
>
	{#each CURRENCIES as item (item.code)}
		{@const active = activeCurrency === item.code}
		<button
			type="button"
			data-currency={item.code}
			aria-pressed={active}
			title={locale === "ar" ? item.titleAr : item.titleEn}
			disabled={switching}
			onclick={() => selectCurrency(item.code)}
			class={`cursor-pointer rounded-full px-2 py-1 text-[0.78em] font-semibold leading-none tracking-normal normal-case transition-all duration-150 ${
				active
					? "bg-foreground text-background shadow-xs"
					: "text-foreground/65 hover:text-foreground"
			}`}
		>
			{locale === "ar" ? item.ar : item.en}
		</button>
	{/each}
</div>
