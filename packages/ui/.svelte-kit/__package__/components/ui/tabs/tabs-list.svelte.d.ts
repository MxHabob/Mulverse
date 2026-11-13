export { tabsListVariants, type TabsListVariant } from "./variants.js";
import { Tabs as TabsPrimitive } from "../../../primitives/index.js";
import { type TabsListVariant } from "./variants.js";
type $$ComponentProps = TabsPrimitive.ListProps & {
    variant?: TabsListVariant;
};
declare const TabsList: import("svelte").Component<$$ComponentProps, {}, "ref">;
type TabsList = ReturnType<typeof TabsList>;
export default TabsList;
