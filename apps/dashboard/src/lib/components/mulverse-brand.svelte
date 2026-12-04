<script lang="ts">
  type Variant = 'horizontal' | 'full' | 'stacked' | 'symbol' | 'wordmark';
  type Size = 'xs' | 'sm' | 'md' | 'lg';

  type Props = {
    variant?: Variant;
    size?: Size;
    class?: string;
    label?: string;
    priority?: boolean;
    /** Hide wordmark below `sm` breakpoint in horizontal lockup when space is tight */
    compactMobile?: boolean;
  };

  let {
    variant = 'horizontal',
    size = 'md',
    class: className = '',
    label = 'Mulverse',
    priority = false,
    compactMobile = false,
  }: Props = $props();

  const symbolHeights: Record<Size, string> = {
    xs: 'h-[18px] w-auto',
    sm: 'h-6 w-auto',
    md: 'h-7 w-auto',
    lg: 'h-11 w-auto',
  };

  const wordmarkHeights: Record<Size, string> = {
    xs: 'h-[10px] w-auto',
    sm: 'h-[13px] w-auto',
    md: 'h-[15px] w-auto',
    lg: 'h-[20px] w-auto',
  };

  const fullHeights: Record<Size, string> = {
    xs: 'h-10 w-auto',
    sm: 'h-14 w-auto',
    md: 'h-[76px] w-auto',
    lg: 'h-24 w-auto',
  };

  const normalizedVariant = $derived(variant === 'stacked' ? 'full' : variant);
  const fetchPriority = $derived(priority ? ('high' as const) : ('auto' as const));
  const decodingAttr = $derived(priority ? ('sync' as const) : ('async' as const));
</script>

{#if normalizedVariant === 'symbol'}
  <span
    dir="ltr"
    role="img"
    aria-label={label}
    class={`inline-flex shrink-0 select-none items-center justify-center ${className}`}
  >
    <img
      src="/brand/symbol/mulverse-symbol-black.png"
      width="1024"
      height="1045"
      alt=""
      aria-hidden="true"
      draggable="false"
      decoding={decodingAttr}
      fetchpriority={fetchPriority}
      class={`block object-contain dark:hidden ${symbolHeights[size]}`}
    />
    <img
      src="/brand/symbol/mulverse-symbol-white.png"
      width="1024"
      height="1045"
      alt=""
      aria-hidden="true"
      draggable="false"
      decoding={decodingAttr}
      fetchpriority={fetchPriority}
      class={`hidden object-contain dark:block ${symbolHeights[size]}`}
    />
  </span>
{:else if normalizedVariant === 'wordmark'}
  <span
    dir="ltr"
    role="img"
    aria-label={label}
    class={`inline-flex shrink-0 select-none items-center justify-center ${className}`}
  >
    <img
      src="/brand/wordmark/mulverse-wordmark-black.png"
      width="2400"
      height="354"
      alt=""
      aria-hidden="true"
      draggable="false"
      decoding={decodingAttr}
      fetchpriority={fetchPriority}
      class={`block object-contain dark:hidden ${wordmarkHeights[size]}`}
    />
    <img
      src="/brand/wordmark/mulverse-wordmark-white.png"
      width="2400"
      height="354"
      alt=""
      aria-hidden="true"
      draggable="false"
      decoding={decodingAttr}
      fetchpriority={fetchPriority}
      class={`hidden object-contain dark:block ${wordmarkHeights[size]}`}
    />
  </span>
{:else if normalizedVariant === 'full'}
  <span
    dir="ltr"
    role="img"
    aria-label={label}
    class={`inline-flex shrink-0 select-none items-center justify-center ${className}`}
  >
    <img
      src="/brand/logo/mulverse-logo-black.png"
      width="1600"
      height="1250"
      alt=""
      aria-hidden="true"
      draggable="false"
      decoding={decodingAttr}
      fetchpriority={fetchPriority}
      class={`block object-contain dark:hidden ${fullHeights[size]}`}
    />
    <img
      src="/brand/logo/mulverse-logo-white.png"
      width="1600"
      height="1250"
      alt=""
      aria-hidden="true"
      draggable="false"
      decoding={decodingAttr}
      fetchpriority={fetchPriority}
      class={`hidden object-contain dark:block ${fullHeights[size]}`}
    />
  </span>
{:else}
  <span
    dir="ltr"
    role="img"
    aria-label={label}
    class={`inline-flex shrink-0 select-none items-center gap-2 ${className}`}
  >
    <img
      src="/brand/symbol/mulverse-symbol-black.png"
      width="1024"
      height="1045"
      alt=""
      aria-hidden="true"
      draggable="false"
      decoding={decodingAttr}
      fetchpriority={fetchPriority}
      class={`block object-contain dark:hidden ${symbolHeights[size]}`}
    />
    <img
      src="/brand/symbol/mulverse-symbol-white.png"
      width="1024"
      height="1045"
      alt=""
      aria-hidden="true"
      draggable="false"
      decoding={decodingAttr}
      fetchpriority={fetchPriority}
      class={`hidden object-contain dark:block ${symbolHeights[size]}`}
    />
    <span class={compactMobile ? 'hidden sm:inline-flex items-center' : 'inline-flex items-center'}>
      <img
        src="/brand/wordmark/mulverse-wordmark-black.png"
        width="2400"
        height="354"
        alt=""
        aria-hidden="true"
        draggable="false"
        decoding={decodingAttr}
        fetchpriority={fetchPriority}
        class={`block object-contain dark:hidden ${wordmarkHeights[size]}`}
      />
      <img
        src="/brand/wordmark/mulverse-wordmark-white.png"
        width="2400"
        height="354"
        alt=""
        aria-hidden="true"
        draggable="false"
        decoding={decodingAttr}
        fetchpriority={fetchPriority}
        class={`hidden object-contain dark:block ${wordmarkHeights[size]}`}
      />
    </span>
  </span>
{/if}
