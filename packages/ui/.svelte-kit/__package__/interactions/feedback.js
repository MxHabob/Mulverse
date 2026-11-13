export function interactionFeedback(node, initialOptions) {
    let options = initialOptions;
    const isDisabled = () => node.hasAttribute('disabled') || node.getAttribute('aria-disabled') === 'true';
    const emit = (event, userInitiated = false) => {
        if (!isDisabled()) {
            options.system?.emit(event, { source: options.source, userInitiated });
        }
    };
    const onPointerEnter = () => emit('hover');
    const onPointerDown = () => emit('press', true);
    const onFocus = () => emit('focus');
    const onClick = () => emit(options.destination, true);
    node.addEventListener('pointerenter', onPointerEnter);
    node.addEventListener('pointerdown', onPointerDown);
    node.addEventListener('focus', onFocus);
    node.addEventListener('click', onClick);
    return {
        update(nextOptions) {
            options = nextOptions;
        },
        destroy() {
            node.removeEventListener('pointerenter', onPointerEnter);
            node.removeEventListener('pointerdown', onPointerDown);
            node.removeEventListener('focus', onFocus);
            node.removeEventListener('click', onClick);
        }
    };
}
