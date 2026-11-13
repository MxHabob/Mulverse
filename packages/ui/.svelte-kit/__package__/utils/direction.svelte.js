function getDocumentDirection() {
    return typeof document !== "undefined" &&
        document.documentElement.dir === "rtl"
        ? "rtl"
        : "ltr";
}
export function useDocumentDirection() {
    let direction = $state(getDocumentDirection());
    $effect(() => {
        if (typeof document === "undefined")
            return;
        const updateDirection = () => {
            direction = getDocumentDirection();
        };
        const observer = new MutationObserver(updateDirection);
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ["dir"],
        });
        updateDirection();
        return () => observer.disconnect();
    });
    return () => direction;
}
function resolveSide(side, direction) {
    if (side === "inline-start")
        return direction === "rtl" ? "right" : "left";
    if (side === "inline-end")
        return direction === "rtl" ? "left" : "right";
    return side;
}
export function useDirectionAwareSide(side) {
    const getDirection = useDocumentDirection();
    let physicalSide = $state(resolveSide(side(), getDirection()));
    $effect(() => {
        physicalSide = resolveSide(side(), getDirection());
    });
    return () => physicalSide;
}
