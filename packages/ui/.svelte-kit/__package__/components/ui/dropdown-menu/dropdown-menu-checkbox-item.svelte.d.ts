import { DropdownMenu as DropdownMenuPrimitive } from "../../../primitives/index.js";
import { type WithoutChildrenOrChild } from "../../../utils.js";
import type { Snippet } from "svelte";
type $$ComponentProps = WithoutChildrenOrChild<DropdownMenuPrimitive.CheckboxItemProps> & {
    children?: Snippet;
};
declare const DropdownMenuCheckboxItem: import("svelte").Component<$$ComponentProps, {}, "ref" | "checked" | "indeterminate">;
type DropdownMenuCheckboxItem = ReturnType<typeof DropdownMenuCheckboxItem>;
export default DropdownMenuCheckboxItem;
