<script lang="ts" module>
import type { Snippet } from "svelte";
import { type VariantProps, tv } from "tailwind-variants";
import { cn, type WithElementRef } from "../../../utils.js";
import type {
  HTMLAnchorAttributes,
  HTMLButtonAttributes,
} from "svelte/elements";

export const buttonVariants = tv({
  base: "focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 aria-invalid:border-destructive rounded-md border border-transparent bg-clip-padding text-sm font-medium focus-visible:ring-2 aria-invalid:ring-1 motion-safe:transition-[color,background-color,border-color,box-shadow,transform] motion-safe:duration-[var(--duration-fast)] motion-safe:ease-standard motion-safe:hover:-translate-y-px motion-safe:hover:shadow-sm motion-safe:active:not-aria-[haspopup]:translate-y-px motion-safe:active:not-aria-[haspopup]:scale-[.98] [&_svg:not([class*='size-'])]:size-4 group/button inline-flex shrink-0 items-center justify-center whitespace-nowrap outline-none select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  variants: {
    variant: {
      default: "bg-primary text-primary-foreground hover:bg-primary/90",
      outline:
        "border-border bg-card text-foreground hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
      secondary:
        "bg-secondary text-secondary-foreground hover:bg-secondary/80 aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
      ghost:
        "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
      destructive:
        "bg-destructive/10 text-destructive hover:bg-destructive/15 focus-visible:ring-destructive/20 focus-visible:border-destructive/40",
      link: "text-primary underline-offset-4 hover:underline",
    },
    size: {
      default:
        "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
      xs: "h-6 gap-1 rounded-sm px-2 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
      sm: "h-8 gap-1 px-2.5 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
      lg: "h-10 gap-1.5 px-3",
      icon: "size-8",
      "icon-xs": "size-6 rounded-sm [&_svg:not([class*='size-'])]:size-3",
      "icon-sm": "size-8",
      "icon-lg": "size-10",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

export type ButtonVariant = VariantProps<typeof buttonVariants>["variant"];
export type ButtonSize = VariantProps<typeof buttonVariants>["size"];

export type ButtonProps = WithElementRef<HTMLButtonAttributes> &
  WithElementRef<HTMLAnchorAttributes> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    loadingLabel?: string;
    children?: Snippet;
  };
</script>

<script lang="ts">
		import { getInteractionContext } from '../../../interactions/context.js';
		import { interactionFeedback } from '../../../interactions/feedback.js';

	let {
		class: className,
		variant = "default",
		size = "default",
		ref = $bindable(null),
		href = undefined,
		type = "button",
		disabled,
		loading = false,
		loadingLabel = 'Loading',
		children,
		...restProps
	}: ButtonProps = $props();

	const interactions = getInteractionContext();
	const isDisabled = $derived(Boolean(disabled || loading));
</script>

{#if href}
	<a
		{...restProps}
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		href={isDisabled ? undefined : href}
		aria-disabled={isDisabled}
		aria-busy={loading}
		aria-label={loading ? loadingLabel : restProps['aria-label']}
		role={isDisabled ? "link" : undefined}
		tabindex={isDisabled ? -1 : restProps.tabindex}
		use:interactionFeedback={{
			system: interactions,
			source: 'button',
			destination: 'navigation'
		}}
	>
		{#if loading}
			<span
				class="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent"
				aria-hidden="true"
			></span>
		{/if}
		{@render children?.()}
	</a>
{:else}
	<button
		{...restProps}
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		{type}
		disabled={isDisabled}
		aria-busy={loading}
		aria-label={loading ? loadingLabel : restProps['aria-label']}
		use:interactionFeedback={{
			system: interactions,
			source: 'button',
			destination: 'click'
		}}
	>
		{#if loading}
			<span
				class="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent"
				aria-hidden="true"
			></span>
		{/if}
		{@render children?.()}
	</button>
{/if}
