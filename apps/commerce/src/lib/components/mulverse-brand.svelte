<script lang="ts">
  import { Logo } from '@mulverse/ui/components/ui/logo';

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
    priority: _priority = false,
    compactMobile: _compactMobile = false,
  }: Props = $props();

  const logoHeights: Record<Size, string> = {
    xs: 'h-4 w-auto',
    sm: 'h-5 w-auto',
    md: 'h-7 w-auto',
    lg: 'h-10 w-auto',
  };

  const fullHeights: Record<Size, string> = {
    xs: 'h-6 w-auto',
    sm: 'h-8 w-auto',
    md: 'h-10 w-auto',
    lg: 'h-14 w-auto',
  };

  const isFullVariant = $derived(variant === 'full' || variant === 'stacked');
  const resolvedHeight = $derived(isFullVariant ? fullHeights[size] : logoHeights[size]);
</script>

<span
  dir="ltr"
  class={`inline-flex shrink-0 select-none items-center justify-center ${className}`}
>
  <Logo aria-label={label} class={resolvedHeight} />
</span>
