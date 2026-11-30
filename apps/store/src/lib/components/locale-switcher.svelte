<script lang="ts">
	import { Button } from '@mulverse/ui/components/ui/button';
	import { m } from '#lib/paraglide/messages.js';
	import { getStoreLocale, setStoreLocale } from '#lib/i18n.js';

	let locale = $state(getStoreLocale());
	const targetLocale = $derived(locale === 'en' ? 'ar' : 'en');

	function toggleLocale(): void {
		locale = targetLocale;
		setStoreLocale(locale);
	}
</script>

<Button
	variant="ghost"
	class="inline-flex cursor-pointer items-center justify-center !border-0 !bg-transparent px-0 py-[6px] text-[1.34em] font-medium leading-none text-foreground transition-[opacity,color,background-color,border-color,box-shadow,transform] duration-[var(--duration-fast)] [transition-timing-function:var(--ease-standard)] hover:opacity-[0.62] focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[5px]"
	aria-label={m.locale_switch_label()}
	onclick={toggleLocale}
>
	{targetLocale.toUpperCase()}
</Button>
