import { type VariantProps } from 'tailwind-variants';
export declare const linkVariants: import("tailwind-variants").TVReturnType<{
    variant: {
        default: string;
        secondary: string;
        muted: string;
    };
}, undefined, "inline-flex items-center gap-1 rounded-sm text-sm font-medium underline-offset-4 transition-colors duration-[var(--motion-fast)] ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", undefined, undefined, undefined>;
export type LinkVariant = VariantProps<typeof linkVariants>['variant'];
import type { Snippet } from 'svelte';
import type { HTMLAnchorAttributes } from 'svelte/elements';
import { type WithElementRef } from '../../../utils.js';
type Props = WithElementRef<HTMLAnchorAttributes> & {
    children?: Snippet;
    variant?: LinkVariant;
};
declare const Link: import("svelte").Component<Props, {}, "">;
type Link = ReturnType<typeof Link>;
export default Link;
