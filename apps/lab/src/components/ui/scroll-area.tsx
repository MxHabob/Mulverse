import * as React from "react";
import { cn } from "@/lib/utils";

type ScrollAreaProps = React.ComponentPropsWithoutRef<"section"> & {
  label: string;
};

export function ScrollArea({ label, className, tabIndex = 0, ...props }: ScrollAreaProps) {
  return (
    <section
      {...props}
      className={cn("ui-scroll-area", className)}
      data-slot="scroll-area"
      aria-label={label}
      tabIndex={tabIndex}
    />
  );
}
