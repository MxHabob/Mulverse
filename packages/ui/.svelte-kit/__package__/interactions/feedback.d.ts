import type { InteractionSystem } from './system.js';
type FeedbackOptions = {
    system?: InteractionSystem;
    source: string;
    destination: 'click' | 'navigation';
};
export declare function interactionFeedback(node: HTMLElement, initialOptions: FeedbackOptions): {
    update(nextOptions: FeedbackOptions): void;
    destroy(): void;
};
export {};
