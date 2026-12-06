<script lang="ts">
  import { Logo } from '@mulverse/ui/components/ui/logo';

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
    showWordmark: _showWordmark = false,
    class: className = '',
  }: Props = $props();

  const logoSizeClasses: Record<Size, string> = {
    sm: 'h-5 w-auto',
    md: 'h-8 w-auto',
    lg: 'h-11 w-auto',
  };
</script>

{#snippet cosmicSymbol(sz: Size)}
  <span
    dir="ltr"
    class="mulverse-cosmic-loader relative inline-grid shrink-0 place-items-center select-none"
    aria-hidden="true"
  >
    <span class="mulverse-cosmic-aura pointer-events-none absolute -inset-3 rounded-full"></span>
    <Logo aria-hidden="true" class={`mulverse-cosmic-base relative ${logoSizeClasses[sz]}`} />
    <Logo
      aria-hidden="true"
      class={`mulverse-cosmic-shimmer pointer-events-none absolute inset-0 ${logoSizeClasses[sz]}`}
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
