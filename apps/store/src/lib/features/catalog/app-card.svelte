<script lang="ts">
import { Badge } from "@mulverse/ui/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@mulverse/ui/components/ui/card";
import { getText } from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import type { StoreLocale } from "#lib/i18n.js";
import AppLogo from "#lib/components/app-logo.svelte";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  app: App;
  categoryName: string;
  locale: StoreLocale;
  onOpen: (app: App) => void;
};

let { app, categoryName, locale, onOpen }: Props = $props();

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}
</script>

<button
  type="button"
  class="group block h-full w-full rounded-none text-start outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
  aria-label={`${m.store_open_details({}, { locale })}: ${localized(app.name)}`}
  onclick={() => onOpen(app)}
>
  <Card class="h-full min-h-48 rounded-none border-border/70 bg-card/80 shadow-none transition-colors group-hover:border-primary/50">
    <CardContent class="flex h-full flex-col p-0">
      <div class="flex min-h-36 flex-col items-start px-4 pb-3 pt-4 text-start">
        <AppLogo
          {app}
          {locale}
          size={36}
          className="size-9 shrink-0 rounded-none object-contain"
          decorative
        />
        <div class="mt-3 w-full min-w-0 text-start">
          <CardTitle class="truncate text-sm font-medium">{localized(app.name)}</CardTitle>
          <CardDescription class="mt-1 line-clamp-2 text-xs leading-5">
            {localized(app.description)}
          </CardDescription>
        </div>
      </div>
      <div class="flex min-h-10 items-center justify-start border-t border-border/70 px-4 py-2">
        <Badge
          variant="outline"
          class="max-w-full truncate rounded-none px-2 py-1 text-[11px] font-normal"
        >
          {categoryName}
        </Badge>
      </div>
    </CardContent>
  </Card>
</button>
