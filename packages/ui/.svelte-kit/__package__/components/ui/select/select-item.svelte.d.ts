import { Select as SelectPrimitive } from "../../../primitives/index.js";
import { type WithoutChild } from "../../../utils.js";
type $$ComponentProps = WithoutChild<SelectPrimitive.ItemProps> & {
    label: string;
};
declare const SelectItem: import("svelte").Component<$$ComponentProps, {}, "ref">;
type SelectItem = ReturnType<typeof SelectItem>;
export default SelectItem;
