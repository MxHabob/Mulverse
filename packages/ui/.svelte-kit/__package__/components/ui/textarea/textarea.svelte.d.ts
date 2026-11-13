import { type WithElementRef } from "../../../utils.js";
import type { HTMLTextareaAttributes } from "svelte/elements";
type Props = WithElementRef<HTMLTextareaAttributes>;
declare const Textarea: import("svelte").Component<Props, {}, "ref" | "value">;
type Textarea = ReturnType<typeof Textarea>;
export default Textarea;
