<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { Check, CircleAlert, Info, X } from '../../../icons/index.js';
	import {
		toastEventName,
		type ToastCommand,
		type ToastId,
		type ToastNotice,
		type ToastPosition
	} from './toast.svelte.js';

	let { position = 'top-center' }: { position?: ToastPosition } = $props();
	let items = $state<ToastNotice[]>([]);
	const timers = new Map<ToastId, ReturnType<typeof setTimeout>>();
	const positionClass = $derived(
		{
			'top-left': 'left-3 top-3 sm:left-4 sm:top-4',
			'top-center': 'left-1/2 top-3 -translate-x-1/2 sm:top-4',
			'top-right': 'right-3 top-3 sm:right-4 sm:top-4',
			'bottom-left': 'left-3 bottom-3 sm:left-4 sm:bottom-4',
			'bottom-center': 'left-1/2 bottom-3 -translate-x-1/2 sm:bottom-4',
			'bottom-right': 'right-3 bottom-3 sm:right-4 sm:bottom-4'
		}[position]
	);
	function clearTimer(id: ToastId): void {
		const timer = timers.get(id);
		if (!timer) return;
		clearTimeout(timer);
		timers.delete(id);
	}

	function remove(id: ToastId): void {
		clearTimer(id);
		items = items.filter((item) => item.id !== id);
	}

	function dismiss(id: ToastId): void {
		const item = items.find((entry) => entry.id === id);
		if (!item || !item.open) return;

		items = items.map((entry) => (entry.id === id ? { ...entry, open: false } : entry));
		clearTimer(id);
		timers.set(id, setTimeout(() => remove(id), 180));
	}

	function receiveToastEvent(event: Event): void {
		const command = (event as CustomEvent<ToastCommand>).detail;
		if (command.type === 'dismiss') {
			dismiss(command.id);
			return;
		}

		const nextItems = [command.toast, ...items].slice(0, 5);
		for (const item of items) {
			if (!nextItems.some((nextItem) => nextItem.id === item.id)) clearTimer(item.id);
		}
		items = nextItems;

		const duration = command.toast.duration;
		if (duration !== undefined && Number.isFinite(duration) && duration > 0) {
			timers.set(command.toast.id, setTimeout(() => dismiss(command.toast.id), duration));
		}
	}

	onMount(() => {
		window.addEventListener(toastEventName, receiveToastEvent);
		return () => window.removeEventListener(toastEventName, receiveToastEvent);
	});

	onDestroy(() => {
		for (const timer of timers.values()) clearTimeout(timer);
		timers.clear();
	});
</script>

<div
	class={`pointer-events-none fixed z-[var(--layer-toast)] flex w-[min(24rem,calc(100vw-1.5rem))] flex-col gap-2 ${positionClass}`}
	role="region"
	aria-label="Notifications"
>
	{#each items as item (item.id)}
		{#if item.open}
			<div
				class="pointer-events-auto flex items-start gap-3 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-floating"
				data-variant={item.variant}
				role="status"
				aria-live={item.variant === 'error' ? 'assertive' : 'polite'}
				class:animate-in={item.open}
				class:fade-in={item.open}
				class:zoom-in-95={item.open}
				class:animate-out={!item.open}
				class:fade-out={!item.open}
				class:zoom-out-95={!item.open}
				aria-hidden={!item.open}
			>
				<span
					class={`mt-0.5 shrink-0 ${
						item.variant === 'success'
							? 'text-primary'
							: item.variant === 'error' || item.variant === 'warning'
								? 'text-destructive'
								: 'text-muted-foreground'
					}`}
					aria-hidden="true"
				>
					{#if item.variant === 'success'}
						<Check size={16} />
					{:else if item.variant === 'error' || item.variant === 'warning'}
						<CircleAlert size={16} />
					{:else}
						<Info size={16} />
					{/if}
				</span>
				<div class="min-w-0 flex-1">
					<p class="text-sm font-medium leading-5">{item.title}</p>
					{#if item.description}
						<p class="mt-1 text-xs leading-5 text-muted-foreground">{item.description}</p>
					{/if}
				</div>
				<button
					type="button"
					class="shrink-0 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					aria-label="Dismiss notification"
					onclick={() => dismiss(item.id)}
				>
					<X size={14} />
				</button>
			</div>
		{/if}
	{/each}
</div>
