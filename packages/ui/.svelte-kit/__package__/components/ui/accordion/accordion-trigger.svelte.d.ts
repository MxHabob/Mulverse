import type { Snippet } from 'svelte';
import { Accordion as AccordionPrimitive } from '../../../primitives/index.js';
type $$ComponentProps = AccordionPrimitive.TriggerProps & {
    children?: Snippet;
};
declare const AccordionTrigger: import("svelte").Component<$$ComponentProps, {}, "ref">;
type AccordionTrigger = ReturnType<typeof AccordionTrigger>;
export default AccordionTrigger;
