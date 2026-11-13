import { Popover as PopoverPrimitive } from "../../../primitives/index.js";
import PopoverPortal from "./popover-portal.svelte";
import { type WithoutChildrenOrChild } from "../../../utils.js";
import { type PositionSide } from "../../../utils/direction.svelte.js";
import type { ComponentProps } from "svelte";
type $$ComponentProps = Omit<PopoverPrimitive.ContentProps, "side"> & {
    side?: PositionSide;
    portalProps?: WithoutChildrenOrChild<ComponentProps<typeof PopoverPortal>>;
};
declare const PopoverContent: import("svelte").Component<$$ComponentProps, {}, "ref">;
type PopoverContent = ReturnType<typeof PopoverContent>;
export default PopoverContent;
