import type { Snippet } from 'svelte';
type Props = {
    type?: 'single' | 'multiple';
    value?: string | string[];
    onValueChange?: (value: string | string[]) => void;
    disabled?: boolean;
    loop?: boolean;
    orientation?: 'horizontal' | 'vertical';
    class?: string;
    children?: Snippet;
};
declare const Accordion: import("svelte").Component<Props, {}, "value">;
type Accordion = ReturnType<typeof Accordion>;
export default Accordion;
