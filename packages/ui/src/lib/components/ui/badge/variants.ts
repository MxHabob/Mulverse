import { type VariantProps, tv } from "tailwind-variants";

export const badgeVariants = tv({
  base: "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-md border border-transparent px-2 py-0.5 text-[10px] font-semibold [&>svg]:pointer-events-none [&>svg]:size-3 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20",
  variants: {
    variant: {
      default: "bg-primary text-primary-foreground",
      secondary: "bg-secondary text-secondary-foreground",
      destructive: "bg-destructive/10 text-destructive",
      outline: "border-border bg-background text-foreground",
      ghost: "border-transparent bg-transparent text-muted-foreground",
      lime: "bg-accent text-accent-foreground",
      brand: "bg-foreground text-background",
      link: "border-transparent bg-transparent text-primary underline underline-offset-4",
      success: "border-primary/20 bg-primary/15 text-foreground",
      failure: "bg-destructive/10 text-destructive",
      warning: "bg-secondary text-secondary-foreground",
      info: "bg-accent text-accent-foreground",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export type BadgeVariant = VariantProps<typeof badgeVariants>["variant"];
