import * as React from "react"
import { cn } from "cn"
import { Dialog as SheetPrimitive } from "radix-ui"
import { Button } from "@mulverse/ui/components/button"
import { XIcon } from "lucide-react"

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        "bg-black/40 supports-backdrop-filter:backdrop-blur-xs fixed inset-0 z-50 ",
        className
      )}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  variant = "floating",
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left"
  variant?: "floating" | "edge"
  showCloseButton?: boolean
}) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "fixed z-50 flex flex-col bg-card bg-clip-padding text-sm text-card-foreground shadow-xl transition-all duration-150 ease-out data-open:animate-in data-closed:animate-out",
          // Floating Midday-style Inset Sheet (Default)
          variant === "floating" && [
            "data-[side=right]:inset-y-2 data-[side=right]:right-2 data-[side=right]:h-[calc(100vh-1rem)] data-[side=right]:w-[calc(100vw-1rem)] data-[side=right]:sm:max-w-md data-[side=right]:md:max-w-lg data-[side=right]:rounded-xl data-[side=right]:border data-[side=right]:border-border",
            "data-[side=left]:inset-y-2 data-[side=left]:left-2 data-[side=left]:h-[calc(100vh-1rem)] data-[side=left]:w-[calc(100vw-1rem)] data-[side=left]:sm:max-w-md data-[side=left]:md:max-w-lg data-[side=left]:rounded-xl data-[side=left]:border data-[side=left]:border-border",
            "data-[side=top]:inset-x-2 data-[side=top]:top-2 data-[side=top]:max-h-[calc(100vh-1rem)] data-[side=top]:rounded-xl data-[side=top]:border data-[side=top]:border-border",
            "data-[side=bottom]:inset-x-2 data-[side=bottom]:bottom-2 data-[side=bottom]:max-h-[calc(100vh-1rem)] data-[side=bottom]:rounded-xl data-[side=bottom]:border data-[side=bottom]:border-border",
          ],
          // Edge-to-edge Classic Style
          variant === "edge" && [
            "data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:sm:max-w-md data-[side=right]:border-l data-[side=right]:border-border",
            "data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:sm:max-w-md data-[side=left]:border-r data-[side=left]:border-border",
            "data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=top]:border-border",
            "data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=bottom]:border-border",
          ],
          // Animations
          "data-open:fade-in-0 data-[side=bottom]:data-open:slide-in-from-bottom-2 data-[side=left]:data-open:slide-in-from-left-2 data-[side=right]:data-open:slide-in-from-right-2 data-[side=top]:data-open:slide-in-from-top-2",
          "data-closed:fade-out-0 data-[side=bottom]:data-closed:slide-out-to-bottom-2 data-[side=left]:data-closed:slide-out-to-left-2 data-[side=right]:data-closed:slide-out-to-right-2 data-[side=top]:data-closed:slide-out-to-top-2",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close data-slot="sheet-close" asChild>
            <Button
              variant="ghost"
              className="absolute top-4 right-4 h-7 w-7 rounded-full p-0 text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:ring-1 focus-visible:ring-ring"
              size="icon"
            >
              <XIcon className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </Button>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-1.5 p-6 border-b border-border bg-card rounded-t-2xl shrink-0", className)}
      {...props}
    />
  )
}

function SheetBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-body"
      className={cn("flex-1 overflow-y-auto p-6 space-y-4 text-foreground", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex items-center justify-end gap-2.5 p-4 sm:p-5 border-t border-border bg-muted/20 rounded-b-2xl shrink-0", className)}
      {...props}
    />
  )
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "font-heading text-base font-semibold text-foreground tracking-tight",
        className
      )}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-xs text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetBody,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
