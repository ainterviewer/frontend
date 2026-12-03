<script lang="ts">
	import { useSortable } from '@dnd-kit-svelte/svelte/sortable';
	import { untrack } from 'svelte';

	/**
	 * One ranked option: dragged by its handle, or moved a place at a time
	 * with its buttons, which is also how it moves from the keyboard and where
	 * dragging is awkward. Its last button takes it out of the ranking.
	 */
	let {
		id,
		index,
		group,
		text,
		count,
		locked,
		moveUp,
		moveDown,
		remove,
		onmove,
		onremove
	}: {
		id: string;
		/** Its place in the ranking, from 0: its rank less one. */
		index: number;
		/** The ranking it belongs to, so two rankings on a page stay apart. */
		group: string;
		text: string;
		/** How many options are ranked. */
		count: number;
		locked: boolean;
		moveUp: string;
		moveDown: string;
		remove: string;
		onmove: (from: number, to: number) => void;
		onremove: (index: number) => void;
	} = $props();

	const { ref, handleRef, isDragging } = useSortable(
		untrack(() => ({
			id,
			index: () => index,
			group,
			type: group,
			accept: group,
			disabled: () => locked
		}))
	);

	const arrow =
		'flex h-5 w-6 items-center justify-center rounded text-xs text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 focus:ring-2 focus:ring-primary focus:outline-none disabled:invisible';
</script>

<li
	{@attach ref}
	class="flex items-center rounded-xl border-s-4 border-primary bg-white py-1.5 ps-1 pe-1.5 shadow-sm transition-colors {isDragging.current
		? 'opacity-60 shadow-md'
		: ''}"
>
	<span
		{@attach handleRef}
		class="me-1.5 flex h-8 w-6 shrink-0 touch-none items-center justify-center rounded text-gray-400 {locked
			? 'invisible'
			: 'cursor-grab hover:bg-gray-100 hover:text-gray-600 active:cursor-grabbing'}"
		aria-hidden="true"
	>
		<i class="fa-solid fa-grip-vertical"></i>
	</span>
	<span
		class="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-white tabular-nums"
	>
		{index + 1}
	</span>
	<span class="ms-2.5 min-w-0 flex-1 text-sm leading-snug font-medium break-words text-gray-800">
		{text}
	</span>
	{#if !locked}
		<span class="flex shrink-0 flex-col">
			<button
				type="button"
				class={arrow}
				disabled={index === 0}
				onclick={() => onmove(index, index - 1)}
				title={moveUp}
				aria-label="{moveUp}: {text}"
			>
				<i class="fa-solid fa-chevron-up" aria-hidden="true"></i>
			</button>
			<button
				type="button"
				class={arrow}
				disabled={index === count - 1}
				onclick={() => onmove(index, index + 1)}
				title={moveDown}
				aria-label="{moveDown}: {text}"
			>
				<i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
			</button>
		</span>
		<button
			type="button"
			class="flex h-8 w-6 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 focus:ring-2 focus:ring-primary focus:outline-none"
			onclick={() => onremove(index)}
			title={remove}
			aria-label="{remove}: {text}"
		>
			<i class="fa-solid fa-xmark" aria-hidden="true"></i>
		</button>
	{/if}
</li>
