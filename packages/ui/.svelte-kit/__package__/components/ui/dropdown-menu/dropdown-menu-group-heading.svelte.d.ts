import { DropdownMenu as DropdownMenuPrimitive } from "../../../primitives/index.js";
import type { ComponentProps } from "svelte";
type $$ComponentProps = ComponentProps<typeof DropdownMenuPrimitive.GroupHeading> & {
    inset?: boolean;
};
declare const DropdownMenuGroupHeading: import("svelte").Component<$$ComponentProps, {}, "ref">;
type DropdownMenuGroupHeading = ReturnType<typeof DropdownMenuGroupHeading>;
export default DropdownMenuGroupHeading;
