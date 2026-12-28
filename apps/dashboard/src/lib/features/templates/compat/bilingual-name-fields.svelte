<script lang="ts">
import { Input } from "@mulverse/ui/components/ui/input";
import { Label } from "@mulverse/ui/components/ui/label";

let {
  nameAr = $bindable(""),
  nameEn = $bindable(""),
  arValue = $bindable(""),
  enValue = $bindable(""),
  arId = "name-ar",
  enId = "name-en",
  arLabel = "الاسم بالعربي",
  enLabel = "English Name",
  arPlaceholder = "",
  enPlaceholder = "",
  arError = "",
  enError = "",
  required: _required = false,
  enRequired: _enRequired = false,
  arRequired: _arRequired = false,
  disabled = false,
  kind: _kind = "",
  requestSuggestion: _requestSuggestion,
  loadingMessage: _loadingMessage = "",
  failureMessage: _failureMessage = "",
}: {
  nameAr?: string;
  nameEn?: string;
  arValue?: string;
  enValue?: string;
  arId?: string;
  enId?: string;
  arLabel?: string;
  enLabel?: string;
  arPlaceholder?: string;
  enPlaceholder?: string;
  arError?: string;
  enError?: string;
  required?: boolean;
  enRequired?: boolean;
  arRequired?: boolean;
  disabled?: boolean;
  kind?: string;
  requestSuggestion?: unknown;
  loadingMessage?: string;
  failureMessage?: string;
} = $props();
</script>

<div class="grid gap-3 sm:grid-cols-2">
  <div class="space-y-1.5">
    <Label for={arId} class="text-xs font-medium">{arLabel}</Label>
    <Input id={arId} bind:value={arValue} placeholder={arPlaceholder} {disabled} dir="rtl" />
    {#if arError}
      <p class="text-[11px] text-destructive">{arError}</p>
    {/if}
  </div>
  <div class="space-y-1.5">
    <Label for={enId} class="text-xs font-medium">{enLabel}</Label>
    <Input id={enId} bind:value={enValue} placeholder={enPlaceholder} {disabled} dir="ltr" />
    {#if enError}
      <p class="text-[11px] text-destructive">{enError}</p>
    {/if}
  </div>
</div>
