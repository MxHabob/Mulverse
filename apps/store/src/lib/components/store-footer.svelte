<script lang="ts">
import { ArrowUpRight } from "@mulverse/ui/icons";
import { Link } from "@mulverse/ui/components/ui/link";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  locale: StoreLocale;
};

let { locale }: Props = $props();
const year = new Date().getFullYear();
</script>

<footer class="mt-auto border-t border-[var(--store-hairline)] bg-[var(--store-surface)]">
	<div class="store-container flex flex-col gap-5 py-8 sm:flex-row sm:items-center sm:justify-between">
		<div class="space-y-1">
			<div class="flex items-center gap-2">
				<span class="text-base font-bold tracking-tight text-foreground" dir="ltr">
					Mulverse
				</span>
				<span class="text-xs text-muted-foreground">·</span>
				<span class="text-xs font-medium text-muted-foreground">
					{m.store_footer_tagline({}, { locale })}
				</span>
			</div>
			<p class="text-xs text-muted-foreground">
				{m.store_footer_ecosystem({}, { locale })}
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
			<Link
				variant="muted"
				href="https://mulverse.com"
				target="_blank"
				rel="noopener noreferrer"
				class="inline-flex items-center gap-1 text-xs font-medium text-foreground no-underline hover:text-primary hover:no-underline"
			>
				<span>mulverse.com</span>
				<ArrowUpRight class="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
			</Link>
			<span class="store-nums" dir="ltr">© {year} Mulverse</span>
		</div>
	</div>
</footer>
