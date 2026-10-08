import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  // Check if dark mode is active on html / document element
  const isDark = typeof document !== 'undefined' && (
    document.documentElement.classList.contains('dark') ||
    document.body.classList.contains('dark')
  );

  return (
    <Sonner
      theme={props.theme || (isDark ? "dark" : "system")}
      className="toaster group"
      position="bottom-right"
      icons={{
        success: (
          <CircleCheckIcon className="size-4 text-emerald-500" />
        ),
        info: (
          <InfoIcon className="size-4 text-blue-500" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4 text-amber-500" />
        ),
        error: (
          <OctagonXIcon className="size-4 text-rose-500" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin text-primary" />
        ),
      }}
      toastOptions={{
        classNames: {
          toast: "group toast group-[.toaster]:bg-card group-[.toaster]:text-card-foreground group-[.toaster]:border-border group-[.toaster]:shadow-xl group-[.toaster]:rounded-xl font-sans text-xs",
          description: "group-[.toast]:text-muted-foreground text-[11px]",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground text-xs rounded-lg font-medium",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground text-xs rounded-lg",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }

