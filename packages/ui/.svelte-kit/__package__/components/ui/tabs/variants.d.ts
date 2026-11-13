import { type VariantProps } from "tailwind-variants";
export declare const tabsListVariants: import("tailwind-variants").TVReturnType<{
    variant: {
        default: string;
        line: string;
    };
}, undefined, "rounded-lg p-[3px] group-data-horizontal/tabs:h-8 data-[variant=line]:rounded-none group/tabs-list text-muted-foreground inline-flex w-fit items-center justify-center group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col", undefined, undefined, undefined>;
export type TabsListVariant = VariantProps<typeof tabsListVariants>["variant"];
