interface ComboboxItem {
    id: string;
    label: string;
    value: string;
}
type $$ComponentProps = {
    placeholder?: string;
    searchPlaceholder?: string;
    selectedItem?: ComboboxItem;
    items: ComboboxItem[];
    class?: string;
    onSelect?: (item: ComboboxItem) => void;
};
/**
 * ComboboxDropdown
 * A generic searchable dropdown (combobox) using Svelte 5 runes and bits-ui primitives.
 */
declare const ComboboxDropdown: import("svelte").Component<$$ComponentProps, {}, "selectedItem">;
type ComboboxDropdown = ReturnType<typeof ComboboxDropdown>;
export default ComboboxDropdown;
