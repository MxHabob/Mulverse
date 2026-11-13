export type PositionSide = "top" | "right" | "bottom" | "left" | "inline-start" | "inline-end";
export type PhysicalSide = "top" | "right" | "bottom" | "left";
export type TextDirection = "ltr" | "rtl";
export declare function useDocumentDirection(): () => TextDirection;
export declare function useDirectionAwareSide(side: () => PositionSide): () => PhysicalSide;
