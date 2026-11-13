export type ToastVariant = 'default' | 'success' | 'error' | 'info' | 'warning';
export type ToastPosition = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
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
export type ToastCommand = {
    type: 'show';
    toast: ToastNotice;
} | {
    type: 'dismiss';
    id: ToastId;
};
export declare const toastEventName = "mulverse:toast";
export declare const toast: ((title: string, options?: ToastOptions) => string) & {
    success: (title: string, options?: Omit<ToastOptions, "variant">) => string;
    error: (title: string, options?: Omit<ToastOptions, "variant">) => string;
    info: (title: string, options?: Omit<ToastOptions, "variant">) => string;
    warning: (title: string, options?: Omit<ToastOptions, "variant">) => string;
    dismiss: (id: ToastId) => void;
};
