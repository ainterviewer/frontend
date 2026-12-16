<script lang="ts" module>
	const action =
		'rounded-md border border-gray-300 bg-white px-3 py-1.5 text-gray-700 hover:bg-gray-50 disabled:opacity-50';
</script>

<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import {
		forgetSamples,
		interviewCount,
		SAMPLES_DEPENDENCY,
		withSample
	} from '$lib/analysis/samples';
	import { Samples } from '$lib/api';
	import type {
		ContentVersionSummaryPublic,
		LocalizedInterviewGuide,
		SampleStats
	} from '$lib/api/types.gen';
	import { formatDay } from '$lib/utils/datetime';
	import { errorDetail } from '$lib/utils/errors';

	import type { PageData } from './$types';
	import { guideIndex, ruleChips, ruleNames } from './rules';
	import SampleEditor from './SampleEditor.svelte';
	import SampleMembers from './SampleMembers.svelte';
	import SampleStatsView from './SampleStatsView.svelte';

	let { data }: { data: PageData } = $props();

	let projectId = $derived(page.params.project_id ?? '');
	let lang = $derived(page.params.lang ?? '');

	// Defining samples is an editor's action, and the server refuses it from
	// anyone else. Absent permissions mean the least rights, never the most.
	let canEdit = $derived(
		['editor', 'admin'].includes(page.data.permissions?.role ?? '') ||
			(page.data.permissions?.is_owner ?? false)
	);

	let samples = $derived(data.samples);
	let selected = $derived(data.sample);
	// The id on its own: `selected` is a new object after every refresh, and
	// anything reading it (the table's load, the keyed blocks) would re-run
	// for a sample that has not changed. A derived string only moves when the
	// id does.
	let selectedId = $derived(selected?.id ?? '');

	/** What the right-hand side shows: the selected sample, or an editor. */
	let mode = $state<'view' | 'edit' | 'create'>('view');
	let confirmingDelete = $state(false);
	let busy = $state(false);
	let actionError = $state<string | null>(null);

	let stats = $state<SampleStats | null>(null);
	let statsError = $state<string | null>(null);
	// Cleared only for another sample. A refresh after an edit to this one
	// keeps the last counts up until the new ones land, rather than dropping
	// the section to "Counting…" and shifting everything under it.
	let statsFor: string | null = null;
	$effect(() => {
		const request = data.stats;
		if (statsFor !== (selected?.id ?? null)) {
			statsFor = selected?.id ?? null;
			stats = null;
		}
		statsError = null;
		if (!request) return;
		let disposed = false;
		request.then(({ data: body, error }) => {
			if (disposed) return;
			if (body) stats = body;
			else statsError = errorDetail(error, 'Could not count this sample.');
		});
		return () => {
			disposed = true;
		};
	});

	let guide = $state<LocalizedInterviewGuide | null>(null);
	// Published versions only (see `load`).
	let versions = $state<ContentVersionSummaryPublic[]>([]);
	$effect(() => {
		data.guide.then(({ data: body }) => (guide = body ?? null));
		data.versions.then(({ data: body }) => (versions = body?.items ?? []));
	});

	let index = $derived(guideIndex(guide, lang));
	let languages = $derived(
		(page.data.project?.available_languages ?? []).map(
			(language: { code: string }) => language.code
		)
	);

	let names = $derived(ruleNames(index, versions));

	/** After a change: the list, the bar above the views and the stats. */
	async function refresh() {
		forgetSamples(projectId);
		await invalidate(SAMPLES_DEPENDENCY);
	}

	function create() {
		mode = 'create';
		confirmingDelete = false;
		actionError = null;
	}

	function select(id: string) {
		mode = 'view';
		confirmingDelete = false;
		actionError = null;
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- this page with another sample, not a route
		goto(withSample(page.url, id), { noScroll: true, keepFocus: true });
	}

	async function saved(id: string) {
		forgetSamples(projectId);
		mode = 'view';
		if (id !== selected?.id) select(id);
		else await refresh();
	}

	async function act(run: () => Promise<{ error?: unknown }>, failure: string) {
		busy = true;
		actionError = null;
		const { error } = await run();
		busy = false;
		if (error) {
			actionError = errorDetail(error, failure);
			return false;
		}
		await refresh();
		return true;
	}

	function path() {
		return { project_id: projectId, sample_id: selected?.id ?? '' };
	}

	async function remove() {
		const fallback = samples.find((sample) => sample.is_default);
		const done = await act(
			() => Samples.deleteSample({ path: path() }),
			'Could not delete the sample.'
		);
		confirmingDelete = false;
		if (done && fallback) select(fallback.id);
	}
</script>

<div class="flex flex-col gap-6">
	<div class="max-w-2xl">
		<h1 class="page-title">Samples</h1>
		<p class="mt-1 text-gray-600">
			A sample is who the analysis is about. Explore, the codebook’s counts, coding and the report
			all count over the sample chosen above them, and their own filters only narrow within it, so
			two views never describe different people.
		</p>
	</div>

	<div class="grid items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
		<nav class="flex flex-col gap-1.5" aria-label="Samples">
			{#each samples as sample (sample.id)}
				{@const current = mode !== 'create' && sample.id === selected?.id}
				<button
					type="button"
					onclick={() => select(sample.id)}
					aria-current={current}
					class="min-h-16 rounded-lg border px-3 py-2 text-left transition-colors {current
						? 'border-primary bg-white shadow-sm'
						: 'border-gray-200 bg-white/60 hover:bg-white'}"
				>
					<span class="flex items-center gap-2">
						<span class="min-w-0 flex-1 truncate font-medium text-gray-800">{sample.name}</span>
						{#if sample.is_default}
							<span class="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
								Default
							</span>
						{/if}
					</span>
					<span class="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
						{interviewCount(sample.size)}
						{#if sample.frozen_at}
							<span class="text-sky-700"><i class="fa-solid fa-snowflake"></i> Frozen</span>
						{/if}
						{#if (sample.stale ?? []).length > 0}
							<span class="text-amber-700">
								<i class="fa-solid fa-triangle-exclamation"></i> Rule out of date
							</span>
						{/if}
					</span>
				</button>
			{/each}
			{#if canEdit}
				<button
					type="button"
					onclick={create}
					aria-current={mode === 'create'}
					class="flex min-h-16 items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2 text-sm transition-colors {mode ===
					'create'
						? 'border-primary bg-white text-primary'
						: 'border-gray-300 text-gray-500 hover:border-primary hover:bg-white hover:text-primary'}"
				>
					<i class="fa-solid fa-plus"></i>New sample
				</button>
			{/if}
		</nav>

		{#if mode === 'create'}
			<section class="rounded-lg border border-gray-200 bg-white p-5">
				<h2 class="mb-4 text-lg font-medium text-gray-800">New sample</h2>
				<SampleEditor
					{projectId}
					sample={null}
					{languages}
					{versions}
					guide={index}
					onsaved={(sample) => saved(sample.id)}
					oncancel={() => (mode = 'view')}
				/>
			</section>
		{:else if selected}
			<section class="min-w-0 rounded-lg border border-gray-200 bg-white">
				{#if mode === 'edit'}
					<div class="p-5">
						<h2 class="mb-4 text-lg font-medium text-gray-800">Edit “{selected.name}”</h2>
						{#key selectedId}
							<SampleEditor
								{projectId}
								sample={selected}
								{languages}
								{versions}
								guide={index}
								onsaved={(sample) => saved(sample.id)}
								oncancel={() => (mode = 'view')}
							/>
						{/key}
					</div>
				{:else}
					<!-- Who the sample is: its name, what it asks, and what can be done to it. -->
					<div class="flex flex-col gap-3 p-5">
						<div class="flex flex-wrap items-start justify-between gap-3">
							<div class="min-w-0">
								<h2 class="text-lg font-medium text-gray-800">{selected.name}</h2>
								{#if selected.description}
									<p class="mt-0.5 text-sm text-gray-600">{selected.description}</p>
								{/if}
							</div>
							{#if canEdit}
								<div class="flex flex-wrap items-center gap-2 text-sm">
									<button type="button" class={action} onclick={() => (mode = 'edit')}>
										<i class="fa-solid fa-pen mr-1.5"></i>Edit
									</button>
									{#if !selected.is_default}
										<button
											type="button"
											class={action}
											disabled={busy}
											onclick={() =>
												act(
													() => Samples.setDefaultSample({ path: path() }),
													'Could not make this the default.'
												)}
										>
											Make default
										</button>
									{/if}
									{#if selected.frozen_at}
										<button
											type="button"
											class={action}
											disabled={busy}
											onclick={() =>
												act(
													() => Samples.unfreezeSample({ path: path() }),
													'Could not unfreeze the sample.'
												)}
										>
											Unfreeze
										</button>
									{:else}
										<button
											type="button"
											class={action}
											disabled={busy}
											title="Keep the interviews it holds now, so new ones do not join it: for an analysis that must not change under you."
											onclick={() =>
												act(
													() => Samples.freezeSample({ path: path() }),
													'Could not freeze the sample.'
												)}
										>
											<i class="fa-solid fa-snowflake mr-1.5"></i>Freeze
										</button>
									{/if}
									{#if !selected.is_default}
										{#if confirmingDelete}
											<button
												type="button"
												disabled={busy}
												onclick={remove}
												class="rounded-md bg-red-600 px-3 py-1.5 text-white hover:bg-red-700 disabled:opacity-50"
											>
												Delete “{selected.name}”
											</button>
											<button
												type="button"
												class={action}
												onclick={() => (confirmingDelete = false)}
											>
												Keep it
											</button>
										{:else}
											<button
												type="button"
												class="{action} text-red-700"
												onclick={() => (confirmingDelete = true)}
											>
												Delete
											</button>
										{/if}
									{/if}
								</div>
							{/if}
						</div>

						{#if selected.frozen_at}
							<p class="text-sm text-sky-800">
								<i class="fa-solid fa-snowflake mr-1"></i>
								Frozen on {formatDay(selected.frozen_at)}: it holds the interviews it held then, and
								new ones do not join it.
							</p>
						{/if}
						{#if actionError}<p class="text-sm text-red-600">{actionError}</p>{/if}

						<ul class="flex flex-wrap gap-1.5" aria-label="Rules">
							{#each ruleChips(selected.rules, names) as chip, i (i)}
								<li
									class="flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-sm {chip.stale
										? 'border-amber-200 bg-amber-50'
										: 'border-gray-200 bg-gray-50'}"
								>
									{#if chip.stale}
										<i class="fa-solid fa-triangle-exclamation text-xs text-amber-600"></i>
									{/if}
									<span class="max-w-[16rem] truncate text-gray-500" title={chip.label}>
										{chip.label}
									</span>
									{#if chip.value}
										<span class="truncate font-medium text-gray-800" title={chip.value}>
											{chip.value}
										</span>
									{/if}
								</li>
							{/each}
						</ul>
					</div>

					<div class="border-t border-gray-100 p-5">
						<h3 class="mb-3 text-sm font-medium text-gray-700">Who it holds</h3>
						{#if stats}
							<SampleStatsView {stats} />
						{:else if statsError}
							<p class="text-sm text-red-600">{statsError}</p>
						{:else}
							<p class="text-sm text-gray-400">Counting…</p>
						{/if}
					</div>

					<div class="border-t border-gray-100 p-5">
						<h3 class="mb-3 text-sm font-medium text-gray-700">Interviews</h3>
						{#key selectedId}
							<SampleMembers
								{projectId}
								{lang}
								sampleId={selectedId}
								{canEdit}
								onchange={refresh}
							/>
						{/key}
					</div>
				{/if}
			</section>
		{:else}
			<p class="text-gray-500">Could not load this project’s samples.</p>
		{/if}
	</div>
</div>
