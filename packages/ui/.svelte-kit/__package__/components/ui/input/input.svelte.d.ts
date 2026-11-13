import { type WithElementRef } from "../../../utils.js";
import type { HTMLInputAttributes, HTMLInputTypeAttribute } from "svelte/elements";
type InputType = Exclude<HTMLInputTypeAttribute, "file">;
type Props = WithElementRef<Omit<HTMLInputAttributes, "type"> & ({
    type: "file";
    files?: FileList;
} | {
    type?: InputType;
    files?: undefined;
})>;
declare const Input: import("svelte").Component<Props, {}, "ref" | "value" | "checked" | "files">;
type Input = ReturnType<typeof Input>;
export default Input;
