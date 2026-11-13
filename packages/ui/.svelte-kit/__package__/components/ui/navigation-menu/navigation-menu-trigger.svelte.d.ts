import type { Snippet } from 'svelte';
import { NavigationMenu as NavigationMenuPrimitive } from '../../../primitives/index.js';
type $$ComponentProps = NavigationMenuPrimitive.TriggerProps & {
    children?: Snippet;
};
declare const NavigationMenuTrigger: import("svelte").Component<$$ComponentProps, {}, "ref">;
type NavigationMenuTrigger = ReturnType<typeof NavigationMenuTrigger>;
export default NavigationMenuTrigger;
