<script lang="ts">
	import { format } from 'd3-format';

	import type { FacetCount, SampleStats } from '$lib/api/types.gen';
	import { formatDay } from '$lib/utils/datetime';

	import { STATUS_LABELS, TYPE_LABELS } from './rules';

	/**
	 * Who a sample holds: how its rules come to its size, and what it is made
	 * of. Shown for a saved sample and, live, for rules being edited, so the
	 * cost of a rule is visible before it is saved. Laid out by the width it is
	 * given, which is the whole panel on the page and a side column in the
	 * editor.
	 */
	let { stats }: { stats: SampleStats } = $props();

	const formatNumber = format(',');
	const formatPercent = format('.0%');

	type Step = { label: string; count: string; tone: 'step' | 'in' | 'out' | 'total' };

	/**
	 * The steps that changed anything, in the order they apply, ending in the
	 * size. A rule step that repeats the one before is a rule left unset (or
	 * one that removed nobody), and a box saying so would only lengthen the
	 * strip.
	 */
	let steps = $derived.by((): Step[] => {
		const funnel = stats.funnel;
		const rows: Step[] = [];
		if (funnel.columns == null) {
			rows.push({ label: 'Held when frozen', count: formatNumber(funnel.base), tone: 'step' });
		} else {
			rows.push({
				label: 'Match the interview rules',
				count: formatNumber(funnel.columns),
				tone: 'step'
			});
			if (funnel.survey != null && funnel.survey !== funnel.columns) {
				rows.push({ label: 'Survey answers', count: formatNumber(funnel.survey), tone: 'step' });
			}
			if (funnel.one_per_participant != null && funnel.one_per_participant !== funnel.survey) {
				rows.push({
					label: 'One per participant',
					count: formatNumber(funnel.one_per_participant),
					tone: 'step'
				});
			}
		}
		if (funnel.pinned_in > 0) {
			rows.push({
				label: 'Added by hand',
				count: `+${formatNumber(funnel.pinned_in)}`,
				tone: 'in'
			});
		}
		if (funnel.pinned_out > 0) {
			rows.push({
				label: 'Removed by hand',
				count: `−${formatNumber(funnel.pinned_out)}`,
				tone: 'out'
			});
		}
		rows.push({ label: 'In the sample', count: formatNumber(funnel.size), tone: 'total' });
		return rows;
	});

	const TONES: Record<Step['tone'], string> = {
		step: 'border-gray-200 bg-gray-50 text-gray-800',
		in: 'border-emerald-200 bg-emerald-50 text-emerald-800',
		out: 'border-rose-200 bg-rose-50 text-rose-800',
		total: 'border-primary/30 bg-primary/10 text-primary'
	};

	let completed = $derived(
		(stats.status ?? []).find((entry) => entry.value === 'completed')?.count ?? 0
	);

	function entries(counts: FacetCount[] | undefined, label: (entry: FacetCount) => string) {
		return (counts ?? []).map((entry) => ({ label: label(entry), count: entry.count }));
	}

	let breakdowns = $derived(
		[
			{
				title: 'Type',
				entries: entries(
					stats.type,
					(e) => TYPE_LABELS[e.value as keyof typeof TYPE_LABELS] ?? e.value
				)
			},
			{
				title: 'Status',
				entries: entries(
					stats.status,
					(e) => STATUS_LABELS[e.value as keyof typeof STATUS_LABELS] ?? e.value
				)
			},
			{ title: 'Language', entries: entries(stats.language, (e) => e.value.toUpperCase()) },
			{ title: 'Guide version', entries: entries(stats.version, (e) => e.label ?? `#${e.value}`) }
		].filter((breakdown) => breakdown.entries.length > 0)
	);
</script>

<div class="flex flex-col gap-4">
	<ol
		class="flex flex-wrap items-center gap-x-1.5 gap-y-2"
		aria-label="How the rules come to the size"
	>
		{#each steps as step, i (step.label)}
			{#if i > 0}
				<li aria-hidden="true" class="text-xs text-gray-300">
					<i class="fa-solid fa-chevron-right"></i>
				</li>
			{/if}
			<li class="rounded-md border px-3 py-1.5 {TONES[step.tone]}">
				<span class="block text-lg leading-tight font-semibold tabular-nums">{step.count}</span>
				<span class="block text-xs opacity-80">{step.label}</span>
			</li>
		{/each}
	</ol>

	<div class="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-3">
		<div class="rounded-md border border-gray-200 px-3 py-2">
			<div class="text-xs font-medium tracking-wide text-gray-500 uppercase">Completed</div>
			<div class="mt-1 text-lg leading-tight font-semibold text-gray-800 tabular-nums">
				{stats.funnel.size > 0 ? formatPercent(completed / stats.funnel.size) : '—'}
			</div>
			<div class="text-xs text-gray-500">
				{formatNumber(completed)} of {formatNumber(stats.funnel.size)}
			</div>
		</div>
		<div class="rounded-md border border-gray-200 px-3 py-2">
			<div class="text-xs font-medium tracking-wide text-gray-500 uppercase">Started</div>
			{#if stats.first_created_at && stats.last_created_at}
				<div class="mt-1 text-sm font-medium text-gray-800">
					{formatDay(stats.first_created_at)}
				</div>
				<div class="text-xs text-gray-500">to {formatDay(stats.last_created_at)}</div>
			{:else}
				<div class="mt-1 text-lg font-semibold text-gray-400">—</div>
			{/if}
		</div>

		{#each breakdowns as breakdown (breakdown.title)}
			<div class="rounded-md border border-gray-200 px-3 py-2">
				<div class="mb-1.5 text-xs font-medium tracking-wide text-gray-500 uppercase">
					{breakdown.title}
				</div>
				<ul class="flex flex-col gap-1">
					{#each breakdown.entries as entry (entry.label)}
						<li class="text-sm">
							<div class="flex items-baseline justify-between gap-2">
								<span class="truncate text-gray-700" title={entry.label}>{entry.label}</span>
								<span class="shrink-0 text-gray-600 tabular-nums">{formatNumber(entry.count)}</span>
							</div>
							<div class="mt-0.5 h-1.5 rounded-full bg-gray-100">
								<div
									class="h-1.5 rounded-full bg-gray-400"
									style="width: {(entry.count / Math.max(1, stats.funnel.size)) * 100}%"
								></div>
							</div>
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</div>
</div>
