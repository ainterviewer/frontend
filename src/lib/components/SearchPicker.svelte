<!--
@component
The frame of a searchable picker, in the style of the header's project
switcher: a trigger, and a popover with a search field (under an optional
title) and the items under titled groups, chosen by mouse or by arrow keys
and Enter.

The caller owns what is chosen. It draws the trigger's contents and each row,
says which items match a search, and handles a selection; single choice
closes the popover on it, `multiple` keeps it open.
-->
<script lang="ts" module>
	export interface PickerGroup<T> {
		key: string;
		title: string;
		/** A line under the title, about every item in the group. */
		note?: string | null;
		items: T[];
	}
</script>

<script lang="ts" generics="T">
	import { Popover } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import { fly } from 'svelte/transition';

	let {
		groups,
		key,
		matches,
		isChosen,
		isDisabled = () => false,
		onSelect,
		multiple = false,
		open = $bindable(false),
		id,
		disabled = false,
		label,
		title,
		searchLabel = 'Search',
		emptyText = 'Nothing found.',
		trigger,
		heading,
		row
	}: {
		/** Every item, grouped; a group the search leaves empty is hidden. */
		groups: PickerGroup<T>[];
		key: (item: T) => string;
		/** Whether an item matches the search, given in lower case and trimmed. */
		matches: (item: T, needle: string) => boolean;
		isChosen: (item: T) => boolean;
		isDisabled?: (item: T) => boolean;
		onSelect: (item: T) => void;
		/** Ticks instead of a check, and stays open on a selection. */
		multiple?: boolean;
		open?: boolean;
		/** For a `<label for>` outside. */
		id?: string;
		disabled?: boolean;
		/** The trigger's and the list's accessible name. */
		label: string;
		/** A heading over the search, for a picker whose field label does not
		 *  already say what it picks. */
		title?: string;
		searchLabel?: string;
		emptyText?: string;
		/** The trigger's contents, before its chevron. */
		trigger: Snippet;
		/** Beside the title, on its right. */
		heading?: Snippet;
		/** A row's contents, after its check. */
		row: Snippet<[T]>;
	} = $props();

	let query = $state('');
	let highlighted = $state(0);
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- written from an attachment, read from a key handler; nothing renders from it
	const rows = new Map<string, HTMLElement>();

	let shown = $derived.by(() => {
		const needle = query.trim().toLowerCase();
		return groups
			.map((group) => ({
				...group,
				items: needle ? group.items.filter((item) => matches(item, needle)) : group.items
			}))
			.filter((group) => group.items.length > 0);
	});

	let flat = $derived(shown.flatMap((group) => group.items));

	function onOpenChange(next: boolean) {
		if (!next) return;
		query = '';
		highlighted = Math.max(
			flat.findIndex((item) => isChosen(item)),
			0
		);
	}

	function select(item: T) {
		if (isDisabled(item)) return;
		onSelect(item);
		if (!multiple) open = false;
	}

	function move(delta: number) {
		if (flat.length === 0) return;
		highlighted = Math.min(Math.max(highlighted + delta, 0), flat.length - 1);
		rows.get(key(flat[highlighted]))?.scrollIntoView({ block: 'nearest' });
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			move(1);
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			move(-1);
		} else if (event.key === 'Enter') {
			event.preventDefault();
			const item = flat[highlighted];
			if (item !== undefined) select(item);
		}
	}
</script>

<Popover.Root bind:open {onOpenChange}>
	<Popover.Trigger
		{id}
		{disabled}
		aria-label={label}
		class="flex w-full min-w-64 cursor-pointer items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2 text-left text-sm text-gray-900 shadow-sm hover:border-gray-400 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
	>
		{@render trigger()}
		<i class="fa-solid fa-chevron-down text-[0.6rem] text-gray-500"></i>
	</Popover.Trigger>
	<Popover.Portal>
		<Popover.Content
			class="z-2000 w-96 overflow-hidden rounded-md border border-gray-200 bg-white text-gray-900 shadow-lg focus:outline-none"
			sideOffset={4}
			align="start"
			forceMount
		>
			{#snippet child({ wrapperProps, props, open: contentOpen })}
				{#if contentOpen}
					<div {...wrapperProps}>
						<div {...props} transition:fly={{ duration: 150, y: -5 }} {onkeydown}>
							{#if title}
								<div
									class="flex items-baseline justify-between border-b border-gray-200 px-3 py-2 text-sm font-semibold"
								>
									{title}
									{@render heading?.()}
								</div>
							{/if}
							<div class="border-b border-gray-200 p-2">
								<div class="relative">
									<i
										class="fa-solid fa-magnifying-glass pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-gray-400"
									></i>
									<!-- svelte-ignore a11y_autofocus -->
									<input
										autofocus
										type="text"
										bind:value={query}
										oninput={() => (highlighted = 0)}
										placeholder={searchLabel}
										aria-label={searchLabel}
										class="w-full rounded-md border border-gray-300 py-1.5 pr-2 pl-7 text-sm placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
									/>
								</div>
							</div>
							<div
								class="max-h-80 overflow-y-auto py-1"
								role="listbox"
								aria-label={label}
								aria-multiselectable={multiple}
							>
								{#if flat.length === 0}
									<p class="px-3 py-4 text-center text-sm text-gray-500">{emptyText}</p>
								{:else}
									{#each shown as group (group.key)}
										<div class="px-3 pt-2 pb-1">
											<div
												class="text-[0.65rem] font-semibold tracking-wide text-gray-400 uppercase"
											>
												{group.title}
											</div>
											{#if group.note}
												<div class="text-xs text-gray-400">{group.note}</div>
											{/if}
										</div>
										{#each group.items as item (key(item))}
											{@const index = flat.indexOf(item)}
											{@const selected = isChosen(item)}
											<button
												type="button"
												role="option"
												aria-selected={selected}
												disabled={isDisabled(item)}
												{@attach (node) => {
													const k = key(item);
													rows.set(k, node);
													return () => rows.delete(k);
												}}
												onclick={() => select(item)}
												onmouseenter={() => (highlighted = index)}
												class="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-gray-700 disabled:cursor-not-allowed disabled:opacity-40 {highlighted ===
												index
													? 'bg-gray-100'
													: 'bg-transparent'}"
											>
												<span class="w-3.5 shrink-0 text-xs text-primary">
													{#if multiple}
														<i
															class={selected ? 'fa-solid fa-square-check' : 'fa-regular fa-square'}
														></i>
													{:else if selected}
														<i class="fa-solid fa-check"></i>
													{/if}
												</span>
												{@render row(item)}
											</button>
										{/each}
									{/each}
								{/if}
							</div>
						</div>
					</div>
				{/if}
			{/snippet}
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>
