<script lang="ts">
	import { move } from '@dnd-kit/helpers';
	import {
		DragDropProvider,
		type DragEndEvent,
		type DragOverEvent,
		KeyboardSensor,
		PointerSensor
	} from '@dnd-kit-svelte/svelte';
	import { untrack } from 'svelte';

	import { getUiText } from '$lib/respondentText';
	import {
		encodeRankingAnswer,
		moveTo,
		parseRankingAnswer,
		rankingBounds,
		shownOrder
	} from '$lib/survey/ranking';

	import RankingOption from './RankingOption.svelte';

	/**
	 * A ranking: options put in order of preference, answered as one.
	 *
	 * Nothing is ranked to begin with, so no option is ranked for the
	 * respondent by where it happens to start. They pick options from the
	 * ones below into the ranking, each going in next, between `min_entries`
	 * and `max_entries` of them (`rankingBounds`), and put the ranked ones in
	 * order by dragging or with the arrows. The answer is a JSON array of the
	 * ranked options' texts, first choice first (`encodeRankingAnswer`) -- the
	 * library's `RankingItem.encode_answer`.
	 */
	let {
		options,
		optionOrder = null,
		min_entries = null,
		max_entries = null,
		answer = '',
		readonly = false,
		preview = false,
		lang = 'EN',
		phone = false,
		onAnswer
	}: {
		/** As authored: the answer names options from this list. */
		options: string[];
		/**
		 * The order this interview shows the options in, as positions in
		 * `options`: drawn when the interview started, where the item shuffles.
		 */
		optionOrder?: number[] | null;
		min_entries?: number | null;
		max_entries?: number | null;
		/** The submitted answer, shown read-only. */
		answer?: string;
		readonly?: boolean;
		/** Interactive but never submitted: the guide editor's live preview. */
		preview?: boolean;
		lang?: string;
		/** Lay out as on a phone whatever the screen: the editor's phone preview. */
		phone?: boolean;
		onAnswer?: (answer: string) => boolean | void;
	} = $props();

	let t = $derived(getUiText(lang).ranking);

	let bounds = $derived(rankingBounds(options.length, { min_entries, max_entries }));
	let legend = $derived(
		bounds.fewest !== bounds.most
			? t.legendBetween(bounds.fewest, bounds.most)
			: bounds.most === options.length
				? t.legend
				: t.legendTop(bounds.most)
	);

	// Positions in `options`, first choice first. Seeded once: empty, or a
	// submitted answer's ranking.
	let ranked = $state<number[]>(
		untrack(() => (readonly && answer ? parseRankingAnswer(answer, options) : []))
	);
	// The options not ranked, in the order shown.
	let unranked = $derived(
		shownOrder(options, optionOrder).filter((position) => !ranked.includes(position))
	);
	let submitted = $state(false);
	let locked = $derived(readonly || submitted);
	let full = $derived(ranked.length >= bounds.most);
	let complete = $derived(ranked.length >= bounds.fewest && ranked.length > 0);

	const uid = $props.id();
	const group = `ranking-${uid}`;
	const sensors = [KeyboardSensor, PointerSensor];

	// The order is moved as the dragged option passes over the others, as the
	// guide editor's questions are, so the option it displaces steps aside
	// and every rank shown is the one a drop there would give. A cancelled
	// drag (Escape) puts the order back as it was.
	let before: number[] | null = null;

	function onDragStart() {
		before = ranked;
	}

	function onDragOver(event: DragOverEvent) {
		if (locked) return;
		ranked = move(ranked.map(String), event).map(Number);
	}

	function onDragEnd(event: DragEndEvent) {
		if (event.canceled && before) ranked = before;
		before = null;
	}

	function onmove(from: number, to: number) {
		if (locked) return;
		ranked = moveTo(ranked, from, to);
	}

	function rank(position: number) {
		if (locked || full) return;
		ranked = [...ranked, position];
	}

	function unrank(index: number) {
		if (locked) return;
		ranked = ranked.filter((_, i) => i !== index);
	}

	function submit() {
		if (locked || !complete) return;
		// `false`: not sent (the connection is down), so leave it open.
		if (onAnswer?.(encodeRankingAnswer(options, ranked)) === false) return;
		submitted = true;
	}
</script>

<div class="w-full max-w-full min-w-60">
	<fieldset
		class="rounded-2xl border border-gray-100 bg-gray-200 p-3 {phone ? '' : 'sm:p-4'} {readonly
			? 'pointer-events-none'
			: ''}"
	>
		<legend
			class="mx-auto rounded-full bg-white px-3 py-1 text-xs font-semibold tracking-wide text-gray-500 shadow-sm"
		>
			{legend}
		</legend>

		<DragDropProvider {sensors} {onDragStart} {onDragOver} {onDragEnd}>
			{#if ranked.length}
				<ol class="flex flex-col gap-1.5" data-testid="ranked">
					{#each ranked as position, index (position)}
						<RankingOption
							id={String(position)}
							{index}
							{group}
							text={options[position]}
							count={ranked.length}
							{locked}
							moveUp={t.moveUp}
							moveDown={t.moveDown}
							remove={t.remove}
							{onmove}
							onremove={unrank}
						/>
					{/each}
				</ol>
			{:else if !locked}
				<p
					class="rounded-xl border-2 border-dashed border-gray-300 px-3 py-3 text-center text-sm text-gray-500"
				>
					{t.empty}
				</p>
			{/if}
		</DragDropProvider>

		{#if unranked.length}
			<div
				class="flex items-center gap-2 px-1 pt-3 pb-1.5 text-[0.6875rem] font-medium tracking-wide text-gray-500 uppercase"
				aria-hidden="true"
			>
				<span class="h-px flex-1 bg-gray-300"></span>
				{t.notRanked}
				<span class="h-px flex-1 bg-gray-300"></span>
			</div>
			<ul class="flex flex-col gap-1.5" data-testid="unranked">
				{#each unranked as position (position)}
					<li>
						{#if locked}
							<span
								class="flex items-center gap-2 rounded-xl bg-white/60 px-3 py-2 text-sm leading-snug break-words text-gray-500"
							>
								{options[position]}
							</span>
						{:else}
							<button
								type="button"
								class="flex w-full items-center gap-2.5 rounded-xl bg-white/70 py-1.5 ps-2.5 pe-3 text-start text-sm leading-snug font-medium break-words text-gray-700 shadow-sm transition-colors hover:bg-white focus:ring-2 focus:ring-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white/70"
								disabled={full}
								onclick={() => rank(position)}
								aria-label="{t.add}: {options[position]}"
							>
								<span
									class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-dashed border-gray-400 text-xs text-gray-400"
									aria-hidden="true"
								>
									<i class="fa-solid fa-plus"></i>
								</span>
								<span class="min-w-0 flex-1">{options[position]}</span>
							</button>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</fieldset>

	{#if !locked && !preview}
		<div class="mt-2 flex justify-end">
			<button
				class="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white shadow-md transition-all hover:scale-110 hover:shadow-lg focus:ring-2 focus:ring-primary focus:ring-offset-2 active:scale-98 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 disabled:hover:shadow-md"
				onclick={submit}
				disabled={!complete}
				aria-label={t.submit}
				title={t.submit}
			>
				<i class="fa-solid fa-arrow-right rtl:-scale-x-100"></i>
			</button>
		</div>
	{/if}
</div>
