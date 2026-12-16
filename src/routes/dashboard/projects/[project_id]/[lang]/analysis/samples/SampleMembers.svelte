<script lang="ts">
	import { resolve } from '$app/paths';
	import { Samples } from '$lib/api';
	import type { SampleInterview } from '$lib/api/types.gen';
	import { formatDay } from '$lib/utils/datetime';
	import { errorDetail } from '$lib/utils/errors';

	import { STATUS_LABELS, TYPE_LABELS } from './rules';

	/**
	 * The interviews a sample holds, and the project's others, with the
	 * choices made by hand that overrule the rules: an interview added is held
	 * whatever the rules say, one removed is not, and both stay so as the
	 * rules are re-read. (The API calls them pins.)
	 */
	let {
		projectId,
		lang,
		sampleId,
		canEdit,
		onchange
	}: {
		projectId: string;
		lang: string;
		sampleId: string;
		canEdit: boolean;
		/** After a choice by hand changed what the sample holds. */
		onchange: () => void;
	} = $props();

	const PAGE = 50;

	// One template for the header and every row, so a column is sized once and
	// a label can never run into the next one.
	const COLUMNS =
		'grid grid-cols-[6rem_8rem_6.5rem_3.5rem_6.5rem_minmax(0,1fr)_auto_4rem] items-center gap-3 px-4';

	type Side = 'in' | 'out';

	let outside = $state(false);
	let side = $derived<Side>(outside ? 'out' : 'in');
	/**
	 * Each tab's list, both read up front: switching tabs shows the other list
	 * at once rather than emptying the table while it is fetched. Null until a
	 * tab's first page has landed.
	 */
	let lists = $state<Record<Side, SampleInterview[] | null>>({ in: null, out: null });
	let totals = $state<Record<Side, number | null>>({ in: null, out: null });
	let items = $derived(lists[side] ?? []);
	let total = $derived(totals[side] ?? 0);
	let loading = $state(false);
	let error = $state<string | null>(null);
	let busy = $state<string | null>(null);

	/** A page of one tab's list: the first replaces it, a later one extends it. */
	async function read(which: Side, offset: number) {
		if (offset > 0) loading = true;
		const { data, error: fetchError } = await Samples.listSampleInterviews({
			path: { project_id: projectId, sample_id: sampleId },
			query: { offset, limit: PAGE, outside: which === 'out' }
		});
		loading = false;
		if (!data) {
			error = errorDetail(fetchError, 'Could not load the interviews.');
			return;
		}
		error = null;
		lists[which] = offset === 0 ? data.items : [...(lists[which] ?? []), ...data.items];
		totals[which] = data.total;
	}

	/** Both tabs afresh, as after a change moved an interview between them. */
	function readBoth() {
		return Promise.all([read('in', 0), read('out', 0)]);
	}

	// Read again only for another sample: an effect re-running for the same
	// one (a parent handing over the same id anew) would otherwise blank the
	// table and fill it again.
	let shown = '';
	$effect(() => {
		if (sampleId === shown) return;
		shown = sampleId;
		lists = { in: null, out: null };
		totals = { in: null, out: null };
		readBoth();
	});

	async function pin(interview: SampleInterview) {
		// One change at a time. The other rows' buttons are left as they are
		// rather than disabled: dimming every one of them for the length of a
		// request made the whole table blink on each click.
		if (busy) return;
		busy = interview.id;
		const path = { project_id: projectId, sample_id: sampleId, interview_id: interview.id };
		// A choice made by hand is undone; otherwise the interview is put on
		// the side it is not on.
		const { error: pinError } = interview.pinned
			? await Samples.unpinInterview({ path })
			: await Samples.pinInterview({ path, body: { included: outside } });
		busy = null;
		if (pinError) {
			error = errorDetail(pinError, 'Could not change the sample.');
			return;
		}
		await readBoth();
		onchange();
	}

	function actionLabel(interview: SampleInterview) {
		if (interview.pinned) return 'Undo';
		return outside ? 'Add' : 'Remove';
	}
</script>

<div class="flex flex-col gap-3">
	<div class="flex items-center gap-1 text-sm" role="tablist">
		{#each [false, true] as tab (tab)}
			{@const count = totals[tab ? 'out' : 'in']}
			<button
				type="button"
				role="tab"
				aria-selected={outside === tab}
				onclick={() => (outside = tab)}
				class="rounded-md px-3 py-1.5 transition-colors {outside === tab
					? 'bg-surface-200 font-medium text-gray-800'
					: 'text-gray-500 hover:bg-gray-50'}"
			>
				{tab ? 'Not in the sample' : 'In the sample'}
				{#if count != null}
					<span class="text-gray-500">({count.toLocaleString()})</span>
				{/if}
			</button>
		{/each}
	</div>

	{#if error}
		<p class="text-sm text-red-600">{error}</p>
	{/if}

	<div class="overflow-hidden rounded-lg border border-gray-200 bg-white">
		{#if lists[side] !== null && items.length === 0}
			<p class="px-4 py-6 text-center text-sm text-gray-500">
				{outside ? 'Every interview of the project is in the sample.' : 'The sample is empty.'}
			</p>
		{/if}
		{#if items.length > 0}
			<div
				class="{COLUMNS} border-b border-gray-200 bg-gray-50 py-1.5 text-xs font-medium tracking-wide text-gray-500 uppercase"
			>
				<span
					title="The interview’s number in the project, as Explore shows it. Opens the transcript."
				>
					Interview
				</span>
				<span>Type</span>
				<span>Status</span>
				<span title="The language the interview ran in">Lang.</span>
				<span>Started</span>
				<span>Participant ID</span>
				<span></span>
				<span></span>
			</div>
		{/if}
		{#each items as interview (interview.id)}
			<div class="{COLUMNS} border-b border-gray-100 py-2 text-sm last:border-b-0">
				<a
					href={resolve(`/dashboard/projects/${projectId}/${lang}/interviews/${interview.id}`)}
					class="text-primary underline-offset-2 hover:underline"
				>
					{interview.number != null ? `#${interview.number}` : 'Open'}
				</a>
				<span class="truncate text-gray-600">{TYPE_LABELS[interview.type]}</span>
				<span class="truncate text-gray-600">{STATUS_LABELS[interview.status]}</span>
				<span class="text-gray-500">{interview.language?.toUpperCase() ?? ''}</span>
				<span class="text-gray-500">{formatDay(interview.created_at)}</span>
				<span class="truncate text-gray-500" title={interview.participant_pid}>
					{interview.participant_pid ?? ''}
				</span>
				<span>
					{#if interview.pinned}
						<span
							class="rounded-full px-2 py-0.5 text-xs whitespace-nowrap {outside
								? 'bg-rose-50 text-rose-700'
								: 'bg-emerald-50 text-emerald-700'}"
						>
							{outside ? 'Removed by hand' : 'Added by hand'}
						</span>
					{/if}
				</span>
				<span class="text-right">
					{#if canEdit}
						<button
							type="button"
							disabled={busy === interview.id}
							aria-busy={busy === interview.id}
							onclick={() => pin(interview)}
							title={interview.pinned
								? 'Undo the choice made by hand, and let the rules decide again.'
								: outside
									? 'Keep this interview in the sample, whatever the rules say.'
									: 'Keep this interview out of the sample, whatever the rules say.'}
							class="text-xs text-gray-600 hover:text-gray-900 disabled:opacity-50"
						>
							{busy === interview.id ? '…' : actionLabel(interview)}
						</button>
					{/if}
				</span>
			</div>
		{/each}
	</div>

	{#if items.length < total}
		<button
			type="button"
			disabled={loading}
			onclick={() => read(side, items.length)}
			class="self-start text-sm text-primary underline-offset-2 hover:underline disabled:opacity-50"
		>
			{loading ? 'Loading…' : `Show more (${(total - items.length).toLocaleString()} left)`}
		</button>
	{/if}
</div>
