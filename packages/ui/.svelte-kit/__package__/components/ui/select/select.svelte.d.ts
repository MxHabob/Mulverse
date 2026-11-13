import { Select as SelectPrimitive } from "../../../primitives/index.js";
type $$ComponentProps = SelectPrimitive.RootProps & {
    items: NonNullable<SelectPrimitive.RootProps['items']>;
};
declare const Select: import("svelte").Component<$$ComponentProps, {}, "value" | "open">;
type Select = ReturnType<typeof Select>;
export default Select;
