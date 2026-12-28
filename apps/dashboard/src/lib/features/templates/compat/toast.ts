import { toast as baseToast } from "@mulverse/ui/components/ui/toast";

export const toast = Object.assign(baseToast, {
  loading: (title: string, opts?: Record<string, unknown>) => {
    const id = baseToast(title, opts);
    return {
      id,
      update(next: {
        title?: string;
        description?: string;
        duration?: number;
        variant?: "default" | "success" | "error" | "warning" | "info";
      }) {
        if (next.title) {
          if (next.variant === "success") baseToast.success(next.title, next);
          else if (next.variant === "error") baseToast.error(next.title, next);
          else baseToast(next.title, next);
        }
      },
      dismiss() {},
    };
  },
});
