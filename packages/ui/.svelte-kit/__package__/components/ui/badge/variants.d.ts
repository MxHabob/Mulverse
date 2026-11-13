import { type VariantProps } from "tailwind-variants";
export declare const badgeVariants: import("tailwind-variants").TVReturnType<{
    variant: {
        default: string;
        secondary: string;
        destructive: string;
        outline: string;
        ghost: string;
        lime: string;
        brand: string;
        link: string;
        success: string;
        failure: string;
        warning: string;
        info: string;
    };
}, undefined, "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-md border border-transparent px-2 py-0.5 text-[10px] font-semibold [&>svg]:pointer-events-none [&>svg]:size-3 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20", undefined, undefined, undefined>;
export type BadgeVariant = VariantProps<typeof badgeVariants>["variant"];
