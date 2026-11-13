export { badgeVariants, type BadgeVariant } from "./variants.js";
import type { HTMLAnchorAttributes } from "svelte/elements";
import { type WithElementRef } from "../../../utils.js";
import { type BadgeVariant } from "./variants.js";
type $$ComponentProps = WithElementRef<HTMLAnchorAttributes> & {
    variant?: BadgeVariant;
};
declare const Badge: import("svelte").Component<$$ComponentProps, {}, "ref">;
type Badge = ReturnType<typeof Badge>;
export default Badge;
