<script lang="ts">
	import { Button } from '@mulverse/ui';
	import { m } from '#lib/paraglide/messages.js';
	import { getStoreLocale, setStoreLocale } from '#lib/i18n.js';

	let locale = $state(getStoreLocale());

	function toggleLocale(): void {
		locale = locale === 'ar' ? 'en' : 'ar';
		setStoreLocale(locale);
	}
</script>

<Button
	variant="outline"
	size="sm"
	aria-label={m.locale_switch_label()}
	onclick={toggleLocale}
>
	{locale === 'ar' ? m.locale_english() : m.locale_arabic()}
</Button>
