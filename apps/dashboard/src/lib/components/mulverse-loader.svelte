<script lang="ts">
  type Variant = 'page' | 'section' | 'inline';
  type Size = 'sm' | 'md' | 'lg';

  type Props = {
    variant?: Variant;
    size?: Size;
    label?: string;
    showWordmark?: boolean;
    class?: string;
  };

  let {
    variant = 'section',
    size = 'md',
    label = '',
    showWordmark = false,
    class: className = '',
  }: Props = $props();

  const symbolBoxClasses: Record<Size, string> = {
    sm: 'h-7 w-[27px]',
    md: 'h-12 w-[47px]',
    lg: 'h-16 w-[63px]',
  };

  const wordmarkClasses: Record<Size, string> = {
    sm: 'h-[10px] w-auto',
    md: 'h-[12px] w-auto',
    lg: 'h-[14px] w-auto',
  };
</script>

{#snippet cosmicSymbol(sz: Size)}
  <span dir="ltr" class={`mulverse-cosmic-loader relative inline-grid shrink-0 place-items-center select-none ${symbolBoxClasses[sz]}`} aria-hidden="true">
    <span class="mulverse-cosmic-aura pointer-events-none absolute -inset-3 rounded-full"></span>

    <!-- Base exact official cosmic symbol (light / dark asset swap, zero CSS filter inversion) -->
    <img
      src="/brand/symbol/mulverse-symbol-black.png"
      width="1024"
      height="1045"
      alt=""
      draggable="false"
      decoding="async"
      class="mulverse-cosmic-base relative block size-full object-contain dark:hidden"
    />
    <img
      src="/brand/symbol/mulverse-symbol-white.png"
      width="1024"
      height="1045"
      alt=""
      draggable="false"
      decoding="async"
      class="mulverse-cosmic-base relative hidden size-full object-contain dark:block"
    />

    <!-- Subtle particle luminance pass using the exact same symbol geometry -->
    <img
      src="/brand/symbol/mulverse-symbol-black.png"
      width="1024"
      height="1045"
      alt=""
      draggable="false"
      decoding="async"
      class="mulverse-cosmic-shimmer pointer-events-none absolute inset-0 block size-full object-contain dark:hidden"
    />
    <img
      src="/brand/symbol/mulverse-symbol-white.png"
      width="1024"
      height="1045"
      alt=""
      draggable="false"
      decoding="async"
      class="mulverse-cosmic-shimmer pointer-events-none absolute inset-0 hidden size-full object-contain dark:block"
    />
  </span>
{/snippet}

{#if variant === 'inline'}
  <span
    role="status"
    aria-live="polite"
    class={`inline-flex items-center gap-2.5 text-xs text-muted-foreground ${className}`}
  >
    {@render cosmicSymbol(size)}
    {#if label}
      <span class="font-medium text-foreground/80">{label}</span>
    {:else}
      <span class="sr-only">Loading Mulverse</span>
    {/if}
  </span>
{:else if variant === 'page'}
  <div
    role="status"
    aria-live="polite"
    class={`dash-glass-panel flex min-w-[220px] flex-col items-center gap-4 rounded-2xl px-7 py-6 text-center ${className}`}
  >
    {@render cosmicSymbol(size === 'sm' ? 'md' : size)}
    {#if showWordmark}
      <span dir="ltr" class="inline-flex items-center justify-center opacity-90" aria-hidden="true">
        <img
          src="/brand/wordmark/mulverse-wordmark-black.png"
          width="2400"
          height="354"
          alt=""
          draggable="false"
          decoding="async"
          class={`block object-contain dark:hidden ${wordmarkClasses[size]}`}
        />
        <img
          src="/brand/wordmark/mulverse-wordmark-white.png"
          width="2400"
          height="354"
          alt=""
          draggable="false"
          decoding="async"
          class={`hidden object-contain dark:block ${wordmarkClasses[size]}`}
        />
      </span>
    {/if}
    {#if label}
      <span class="text-xs font-medium text-muted-foreground">{label}</span>
    {:else}
      <span class="sr-only">Loading Mulverse</span>
    {/if}
  </div>
{:else}
  <div
    role="status"
    aria-live="polite"
    class={`flex flex-col items-center justify-center gap-3 py-10 text-center ${className}`}
  >
    {@render cosmicSymbol(size)}
    {#if label}
      <span class="text-xs text-muted-foreground">{label}</span>
    {:else}
      <span class="sr-only">Loading Mulverse</span>
    {/if}
  </div>
{/if}
