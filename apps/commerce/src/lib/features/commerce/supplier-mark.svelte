<script lang="ts">
  import type { SupplierKind } from '#lib/commerce-sdk/index.js';
  import { getSupplierIdentity } from './commerce-utils.js';

  type Props = {
    kind: SupplierKind;
    size?: 'xs' | 'sm' | 'md' | 'lg';
    class?: string;
  };

  let { kind, size = 'md', class: className = '' }: Props = $props();

  const identity = $derived(getSupplierIdentity(kind));
  let imageFailed = $state(false);

  $effect(() => {
    kind;
    imageFailed = false;
  });

  const boxClass = $derived(
    size === 'xs'
      ? 'size-6 rounded-md text-[9px]'
      : size === 'sm'
        ? 'size-8 rounded-lg text-[11px]'
        : size === 'lg'
          ? 'size-12 rounded-2xl text-sm'
          : 'size-10 rounded-xl text-xs',
  );

  const imgClass = $derived(
    size === 'xs'
      ? 'size-4 rounded-[4px]'
      : size === 'sm'
        ? 'size-5 rounded-[5px]'
        : size === 'lg'
          ? 'size-8 rounded-lg'
          : 'size-6 rounded-md',
  );
</script>

<span
  dir="ltr"
  class={`relative inline-grid shrink-0 select-none place-items-center overflow-hidden border border-[var(--dash-hairline-strong)] bg-[var(--dash-surface-elevated)] font-semibold tracking-tight text-foreground shadow-xs ${boxClass} ${className}`}
  style={`--supplier-accent: ${identity.accent};`}
  title={identity.name}
>
  <span
    aria-hidden="true"
    class="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-80"
    style={`background-color: ${identity.accent};`}
  ></span>
  {#if identity.logoPath && !imageFailed}
    <img
      src={identity.logoPath}
      alt={identity.name}
      class={`object-contain ${imgClass}`}
      loading="lazy"
      decoding="async"
      onerror={() => {
        imageFailed = true;
      }}
    />
  {:else}
    <span
      class="inline-flex size-full items-center justify-center font-mono font-bold tracking-tight"
      style={`color: ${identity.accent};`}
      aria-label={identity.name}
    >
      {identity.monogram}
    </span>
  {/if}
</span>
