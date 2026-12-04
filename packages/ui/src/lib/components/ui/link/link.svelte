<script lang="ts" module>
import { tv, type VariantProps } from "tailwind-variants";

export const linkVariants = tv({
  base: "inline-flex items-center gap-1 rounded-sm text-sm font-medium underline-offset-4 motion-safe:transition-colors motion-safe:duration-[var(--duration-fast)] motion-safe:ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  variants: {
    variant: {
      default: "text-primary hover:text-primary/80 hover:underline",
      secondary: "text-foreground hover:text-primary hover:underline",
      muted: "text-muted-foreground hover:text-foreground hover:underline",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export type LinkVariant = VariantProps<typeof linkVariants>["variant"];
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '../../../utils.js';
	import { getInteractionContext } from '../../../interactions/context.js';
	import { interactionFeedback } from '../../../interactions/feedback.js';

	type Props = WithElementRef<HTMLAnchorAttributes> & {
		children?: Snippet;
		variant?: LinkVariant;
	};

	let {
		class: className,
		variant = 'default',
		children,
		...restProps
	}: Props = $props();

	const interactions = getInteractionContext();
</script>

<a
	data-slot="link"
	class={cn(linkVariants({ variant }), className)}
	use:interactionFeedback={{ system: interactions, source: 'link', destination: 'navigation' }}
	{...restProps}
>
	{@render children?.()}
</a>
