<script lang="ts">
	import { Switch as SwitchPrimitive } from '../../../primitives/index.js';
	import { cn, type WithoutChildrenOrChild } from '../../../utils.js';

	let {
		ref = $bindable(null),
		checked = $bindable(false),
		class: className,
		...restProps
	}: WithoutChildrenOrChild<SwitchPrimitive.RootProps> = $props();
</script>

<SwitchPrimitive.Root
	bind:ref
	bind:checked
	data-slot="switch"
	class={cn(
		'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-muted transition-colors duration-[var(--duration-normal)] ease-standard data-[state=checked]:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
		className
	)}
	{...restProps}
>
	<SwitchPrimitive.Thumb
		class="pointer-events-none block size-5 rounded-full bg-background shadow-sm ring-0 transition-transform duration-[var(--duration-normal)] ease-standard data-[state=checked]:translate-x-[1.375rem] data-[state=unchecked]:translate-x-0.5"
	/>
</SwitchPrimitive.Root>
