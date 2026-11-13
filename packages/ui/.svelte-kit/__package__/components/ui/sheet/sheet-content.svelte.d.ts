export type SheetSide = 'top' | 'right' | 'bottom' | 'left' | 'start' | 'end';
import { Dialog as SheetPrimitive } from '../../../primitives/index.js';
import { type WithoutChildrenOrChild } from '../../../utils.js';
import type { Snippet } from 'svelte';
type $$ComponentProps = WithoutChildrenOrChild<SheetPrimitive.ContentProps> & {
    portalProps?: WithoutChildrenOrChild<SheetPrimitive.PortalProps>;
    side?: SheetSide;
    showCloseButton?: boolean;
    contentClass?: string;
    children: Snippet;
};
declare const SheetContent: import("svelte").Component<$$ComponentProps, {}, "ref">;
type SheetContent = ReturnType<typeof SheetContent>;
export default SheetContent;
