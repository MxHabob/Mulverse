export type ToastVariant = "default" | "success" | "error" | "info" | "warning";
export type ToastPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";
export type ToastId = string;

export type ToastOptions = {
  description?: string;
  duration?: number;
  variant?: ToastVariant;
};

export type ToastNotice = {
  id: ToastId;
  title: string;
  description?: string;
  variant: ToastVariant;
  open: boolean;
  duration?: number;
};

export type ToastCommand =
  | { type: "show"; toast: ToastNotice }
  | { type: "dismiss"; id: ToastId };

export const toastEventName = "mulverse:toast";

function dispatch(command: ToastCommand): void {
  if (typeof window === "undefined") {
    throw new Error("Toast notifications can only be created in the browser.");
  }

  window.dispatchEvent(
    new CustomEvent<ToastCommand>(toastEventName, { detail: command }),
  );
}

function createToastId(): ToastId {
  if (typeof window === "undefined") {
    throw new Error("Toast notifications can only be created in the browser.");
  }

  return (
    window.crypto.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

function show(title: string, options: ToastOptions = {}): ToastId {
  const id = createToastId();
  dispatch({
    type: "show",
    toast: {
      id,
      title,
      description: options.description,
      variant: options.variant ?? "default",
      open: true,
      duration: options.duration ?? 4000,
    },
  });
  return id;
}

function showWithVariant(variant: ToastVariant) {
  return (title: string, options: Omit<ToastOptions, "variant"> = {}) =>
    show(title, { ...options, variant });
}

export const toast = Object.assign(
  (title: string, options?: ToastOptions) => show(title, options),
  {
    success: showWithVariant("success"),
    error: showWithVariant("error"),
    info: showWithVariant("info"),
    warning: showWithVariant("warning"),
    dismiss: (id: ToastId) => dispatch({ type: "dismiss", id }),
  },
);
