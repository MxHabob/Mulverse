export const toastEventName = 'mulverse:toast';
function dispatch(command) {
    if (typeof window === 'undefined') {
        throw new Error('Toast notifications can only be created in the browser.');
    }
    window.dispatchEvent(new CustomEvent(toastEventName, { detail: command }));
}
function createToastId() {
    if (typeof window === 'undefined') {
        throw new Error('Toast notifications can only be created in the browser.');
    }
    return window.crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
function show(title, options = {}) {
    const id = createToastId();
    dispatch({
        type: 'show',
        toast: {
            id,
            title,
            description: options.description,
            variant: options.variant ?? 'default',
            open: true,
            duration: options.duration ?? 4000
        }
    });
    return id;
}
function showWithVariant(variant) {
    return (title, options = {}) => show(title, { ...options, variant });
}
export const toast = Object.assign((title, options) => show(title, options), {
    success: showWithVariant('success'),
    error: showWithVariant('error'),
    info: showWithVariant('info'),
    warning: showWithVariant('warning'),
    dismiss: (id) => dispatch({ type: 'dismiss', id })
});
