<script lang="ts">
	import { untrack } from 'svelte';

	import { interviewCount } from '$lib/analysis/samples';
	import { Samples } from '$lib/api';
	import type {
		ContentVersionSummaryPublic,
		SamplePreview,
		SamplePublic,
		SampleRules,
		SampleStats,
		SurveyFacet,
		SurveyRule
	} from '$lib/api/types.gen';
	import { apiError, errorDetail } from '$lib/utils/errors';

	import {
		anyOrList,
		BEFORE_VERSIONS,
		facetQuestion,
		type GuideQuestion,
		INTERVIEW_STATUSES,
		INTERVIEW_TYPES,
		lastDay,
		newRules,
		shiftDay,
		STATUS_LABELS,
		toggleAnswer,
		toggled,
		TYPE_LABELS,
		withSurveyRule
	} from './rules';
	import SampleStatsView from './SampleStatsView.svelte';

	/**
	 * Defines a sample: who it holds, by rules that are re-read as interviews
	 * come in. Shows, live, what the rules would hold and how each narrows it,
	 * so a rule's cost is visible before it is saved.
	 */
	let {
		projectId,
		sample,
		languages,
		versions,
		guide,
		onsaved,
		oncancel
	}: {
		projectId: string;
		/** The sample being edited, or null for a new one. */
		sample: SamplePublic | null;
		/** The languages a rule can name: the project's. */
		languages: string[];
		/** Published guide versions, newest first. */
		versions: ContentVersionSummaryPublic[];
		guide: { byPlace: Map<string, GuideQuestion>; byId: Map<string, GuideQuestion> };
		onsaved: (saved: SamplePublic) => void;
		oncancel: () => void;
	} = $props();

	// Copied once: the form is the editor's own until it is saved or dropped,
	// and the page mounts a new editor for another sample.
	const initial = untrack(() => $state.snapshot(sample));
	let name = $state(initial?.name ?? '');
	let description = $state(initial?.description ?? '');
	let rules = $state<SampleRules>(initial?.rules ?? newRules());

	// A frozen sample holds its snapshot: its rules no longer decide anything,
	// and the API refuses to change them (`sample_frozen`).
	const frozen = !!initial?.frozen_at;

	let preview = $state<SamplePreview | null>(null);
	let previewError = $state<string | null>(null);

	// Offered only where the project has interviews from before versions
	// were kept, or the rule already names them.
	let unversioned = $derived(preview?.unversioned ?? 0);
	let offerUnversioned = $derived(unversioned > 0 || (rules.versions ?? []).includes(null));
	let saving = $state(false);
	let saveError = $state<string | null>(null);
	let nameError = $state<string | null>(null);

	// Re-read a moment after the rules stop changing: a click on each option
	// of a survey item is a change, and the answer to the last is the one
	// worth having. Not for a frozen sample, whose rules hold nothing.
	$effect(() => {
		if (frozen) return;
		const body = { rules: $state.snapshot(rules), sample_id: initial?.id ?? null };
		const controller = new AbortController();
		const timer = setTimeout(async () => {
			const { data, error } = await Samples.previewSample({
				path: { project_id: projectId },
				body,
				signal: controller.signal
			});
			if (controller.signal.aborted) return;
			if (data) {
				preview = data;
				previewError = null;
			} else {
				previewError = errorDetail(error, 'Could not count these rules.');
			}
		}, 300);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	});

	// What a frozen sample holds is its snapshot, which a preview of its rules
	// does not read: its own statistics say.
	let frozenStats = $state<SampleStats | null>(null);
	$effect(() => {
		if (!frozen || !initial) return;
		const controller = new AbortController();
		Samples.getSampleStats({
			path: { project_id: projectId, sample_id: initial.id },
			signal: controller.signal
		}).then(({ data, error }) => {
			if (controller.signal.aborted) return;
			if (data) frozenStats = data;
			else previewError = errorDetail(error, 'Could not count this sample.');
		});
		return () => controller.abort();
	});
	let shownStats = $derived(frozen ? frozenStats : (preview?.stats ?? null));

	function chip(on: boolean) {
		return `rounded-full border px-3 py-1 text-sm transition-colors ${
			on
				? 'border-primary bg-primary/10 text-primary'
				: 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
		}`;
	}

	let survey = $derived(rules.survey ?? []);

	function ruleFor(questionId: string): SurveyRule | undefined {
		return survey.find((rule) => rule.question_id === questionId);
	}

	function setRule(questionId: string, next: Omit<SurveyRule, 'question_id'> | null) {
		rules.survey = withSurveyRule(survey, questionId, next);
	}

	function chosenCount(questionId: string) {
		const rule = ruleFor(questionId);
		if (!rule) return 0;
		if (rule.low != null || rule.high != null) return 1;
		return (rule.option_ids?.length ?? 0) + (rule.texts?.length ?? 0);
	}

	// The survey items the editor can express a rule on: those the current
	// guide still asks, since a rule names its question by id.
	let items = $derived(
		(preview?.facets.items ?? [])
			.map((facet) => ({ facet, question: facetQuestion(facet, guide.byPlace) }))
			.filter((entry): entry is { facet: SurveyFacet; question: GuideQuestion } => !!entry.question)
	);

	let languageOptions = $derived([
		...new Set([...languages, ...(rules.languages ?? [])].map((code) => code.toUpperCase()))
	]);

	function dateOf(value: string | null | undefined) {
		return value ? value.slice(0, 10) : '';
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (!name.trim()) {
			nameError = 'Give the sample a name.';
			return;
		}
		saving = true;
		saveError = null;
		nameError = null;
		const body = {
			name: name.trim(),
			description,
			// A frozen sample's rules cannot change, so they are not sent.
			...(frozen ? {} : { rules: $state.snapshot(rules) })
		};
		const { data, error } = initial
			? await Samples.updateSample({ path: { project_id: projectId, sample_id: initial.id }, body })
			: await Samples.createSample({
					path: { project_id: projectId },
					body: { ...body, rules: $state.snapshot(rules) }
				});
		saving = false;
		if (data) {
			onsaved(data);
			return;
		}
		if (apiError(error)?.code === 'sample_name_taken') {
			nameError = 'Another sample of this project has that name.';
		} else {
			saveError = errorDetail(error, 'Could not save the sample.');
		}
	}
</script>

<form onsubmit={save} class="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
	<div class="flex min-w-0 flex-col gap-5">
		<label class="flex flex-col gap-1 text-sm">
			<span class="font-medium text-gray-700">Name</span>
			<input
				bind:value={name}
				maxlength={120}
				class="h-10 rounded-md border border-gray-300 px-3"
				placeholder="Completed Danish respondents"
			/>
			{#if nameError}<span class="text-xs text-red-600">{nameError}</span>{/if}
		</label>
		<label class="flex flex-col gap-1 text-sm">
			<span class="font-medium text-gray-700">Description</span>
			<textarea
				bind:value={description}
				rows={2}
				class="rounded-md border border-gray-300 px-3 py-2"
				placeholder="Who this sample is for, and why."></textarea>
		</label>

		{#if frozen}
			<p class="rounded-md bg-sky-50 px-3 py-2 text-sm text-sky-800">
				<i class="fa-solid fa-snowflake mr-1"></i>
				This sample is frozen: it holds the interviews it held when it was frozen, so its rules are fixed.
				Unfreeze it to change them.
			</p>
		{:else}
			<fieldset class="flex flex-col gap-2">
				<legend class="mb-1 text-sm font-medium text-gray-700">Interview type</legend>
				<div class="flex flex-wrap gap-2">
					{#each INTERVIEW_TYPES as type (type)}
						{@const on = (rules.interview_types ?? []).includes(type)}
						<button
							type="button"
							aria-pressed={on}
							onclick={() => {
								const next = toggled(rules.interview_types ?? [], type);
								// At least one: a sample of no interview type holds nobody.
								if (next.length > 0) rules.interview_types = next;
							}}
							class={chip(on)}
						>
							{TYPE_LABELS[type]}
						</button>
					{/each}
				</div>
			</fieldset>

			<fieldset class="flex flex-col gap-2">
				<legend class="mb-1 text-sm font-medium text-gray-700">
					Status <span class="font-normal text-gray-400">— none chosen is any</span>
				</legend>
				<div class="flex flex-wrap gap-2">
					{#each INTERVIEW_STATUSES as status (status)}
						{@const on = (rules.statuses ?? []).includes(status)}
						<button
							type="button"
							aria-pressed={on}
							onclick={() => (rules.statuses = anyOrList(toggled(rules.statuses ?? [], status)))}
							class={chip(on)}
						>
							{STATUS_LABELS[status]}
						</button>
					{/each}
				</div>
			</fieldset>

			{#if languageOptions.length > 1}
				<fieldset class="flex flex-col gap-2">
					<legend class="mb-1 text-sm font-medium text-gray-700">
						Language <span class="font-normal text-gray-400">— none chosen is any</span>
					</legend>
					<div class="flex flex-wrap gap-2">
						{#each languageOptions as code (code)}
							{@const on = (rules.languages ?? []).includes(code)}
							<button
								type="button"
								aria-pressed={on}
								onclick={() => (rules.languages = anyOrList(toggled(rules.languages ?? [], code)))}
								class={chip(on)}
							>
								{code}
							</button>
						{/each}
					</div>
				</fieldset>
			{/if}

			<fieldset class="flex flex-col gap-2">
				<legend class="mb-1 text-sm font-medium text-gray-700">Started</legend>
				<div class="flex flex-wrap items-center gap-2 text-sm">
					<input
						type="date"
						value={dateOf(rules.created_from)}
						onchange={(e) =>
							(rules.created_from = e.currentTarget.value
								? `${e.currentTarget.value}T00:00:00`
								: null)}
						class="h-9 rounded-md border border-gray-300 px-2"
						aria-label="Started on or after"
					/>
					<span class="text-gray-500">to</span>
					<!-- The rule is exclusive: the day chosen here is kept as the next
					     day's start, so none of its last second is left out. -->
					<input
						type="date"
						value={rules.created_before ? lastDay(rules.created_before) : ''}
						onchange={(e) =>
							(rules.created_before = e.currentTarget.value
								? `${shiftDay(e.currentTarget.value, 1)}T00:00:00`
								: null)}
						class="h-9 rounded-md border border-gray-300 px-2"
						aria-label="Started on or before"
					/>
				</div>
			</fieldset>

			{#if versions.length > 0 || offerUnversioned}
				<fieldset class="flex flex-col gap-2">
					<legend class="mb-1 text-sm font-medium text-gray-700">
						Guide version <span class="font-normal text-gray-400">— none chosen is any</span>
					</legend>
					<div class="flex flex-wrap gap-2">
						{#each versions as version (version.version_no)}
							{@const on = (rules.versions ?? []).includes(version.version_no)}
							<button
								type="button"
								aria-pressed={on}
								onclick={() =>
									(rules.versions = anyOrList(toggled(rules.versions ?? [], version.version_no)))}
								class={chip(on)}
								title={version.label ?? undefined}
							>
								{version.semver ? `v${version.semver}` : `#${version.version_no}`}
							</button>
						{/each}
						{#if offerUnversioned}
							{@const on = (rules.versions ?? []).includes(null)}
							<button
								type="button"
								aria-pressed={on}
								onclick={() => (rules.versions = anyOrList(toggled(rules.versions ?? [], null)))}
								class={chip(on)}
								title="{interviewCount(
									unversioned
								)} in the project ran no guide version: they are from before versions were kept"
							>
								{BEFORE_VERSIONS}
							</button>
						{/if}
					</div>
				</fieldset>
			{/if}

			<label class="flex cursor-pointer items-start gap-3">
				<input
					type="checkbox"
					bind:checked={rules.deduplicate_by_pid}
					class="mt-0.5 h-4 w-4 cursor-pointer rounded border-gray-300 text-primary focus:ring-primary"
				/>
				<span class="min-w-0">
					<span class="block text-sm font-medium text-gray-700">One interview per participant</span>
					<span class="block text-xs text-gray-500">
						Keeps the interview that got furthest for each participant ID, among those the other
						rules keep.
					</span>
				</span>
			</label>

			<fieldset class="flex flex-col gap-2">
				<legend class="mb-1 text-sm font-medium text-gray-700">Survey answers</legend>
				<p class="text-xs text-gray-500">
					Keeps respondents who gave any of the answers chosen for an item; every item with a choice
					must hold. The counts are interviews the other rules keep.
				</p>
				{#each preview?.stale ?? [] as stale (stale.question_id)}
					<div
						class="flex items-center justify-between gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800"
					>
						<span>
							<i class="fa-solid fa-triangle-exclamation mr-1"></i>
							{stale.question_missing
								? 'A rule names a question the guide no longer has.'
								: `“${guide.byId.get(stale.question_id)?.title ?? 'A question'}” names an option the guide no longer offers, which matches nobody.`}
						</span>
						<button
							type="button"
							onclick={() => setRule(stale.question_id, null)}
							class="shrink-0 underline underline-offset-2"
						>
							Remove rule
						</button>
					</div>
				{/each}
				{#if items.length === 0}
					<p class="text-sm text-gray-400">
						{preview ? 'No survey items have answers yet.' : 'Counting…'}
					</p>
				{/if}
				{#each items as { facet, question } (question.id)}
					{@const rule = ruleFor(question.id)}
					{@const chosen = chosenCount(question.id)}
					<details class="rounded-md border border-gray-200 bg-white" open={chosen > 0}>
						<summary class="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm">
							<span class="min-w-0 flex-1 truncate text-gray-700">{question.title}</span>
							{#if chosen > 0}
								<span class="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
									{chosen} chosen
								</span>
							{/if}
						</summary>
						<div class="border-t border-gray-100 px-3 py-2">
							{#if facet.filter === 'range'}
								<div class="flex flex-wrap items-center gap-2 text-sm">
									<input
										value={rule?.low ?? ''}
										placeholder={facet.low ?? 'from'}
										onchange={(e) =>
											setRule(question.id, {
												low: e.currentTarget.value || null,
												high: rule?.high ?? null
											})}
										class="h-8 w-32 rounded-md border border-gray-300 px-2"
										aria-label="From"
									/>
									<span class="text-gray-500">to</span>
									<input
										value={rule?.high ?? ''}
										placeholder={facet.high ?? 'to'}
										onchange={(e) =>
											setRule(question.id, {
												low: rule?.low ?? null,
												high: e.currentTarget.value || null
											})}
										class="h-8 w-32 rounded-md border border-gray-300 px-2"
										aria-label="To"
									/>
									<span class="text-xs text-gray-400">
										{(facet.n_answered ?? 0).toLocaleString()} answered
									</span>
								</div>
							{:else}
								<ul class="flex flex-col gap-1">
									{#each facet.values as value (value.option ?? `text:${value.label}`)}
										{@const optionId =
											value.option != null ? question.optionIds[value.option] : undefined}
										{@const checked =
											value.option != null
												? !!optionId && (rule?.option_ids ?? []).includes(optionId)
												: (rule?.texts ?? []).includes(value.label)}
										<li>
											<label class="flex cursor-pointer items-center gap-2 text-sm">
												<input
													type="checkbox"
													class="h-4 w-4 cursor-pointer rounded border-gray-300 text-primary focus:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
													{checked}
													disabled={value.option != null && !optionId}
													onchange={() =>
														setRule(
															question.id,
															toggleAnswer(rule, optionId ? { optionId } : { text: value.label })
														)}
												/>
												<span class="min-w-0 flex-1 truncate text-gray-700">{value.label}</span>
												<span class="shrink-0 text-xs text-gray-500 tabular-nums">
													{value.count.toLocaleString()}
												</span>
											</label>
										</li>
									{/each}
								</ul>
							{/if}
						</div>
					</details>
				{/each}
			</fieldset>
		{/if}

		{#if saveError}<p class="text-sm text-red-600">{saveError}</p>{/if}

		<div class="flex items-center gap-2">
			<button
				type="submit"
				disabled={saving}
				class="rounded-md bg-primary px-4 py-2 text-sm text-white transition-colors hover:bg-dark disabled:opacity-50"
			>
				{saving ? 'Saving…' : initial ? 'Save changes' : 'Create sample'}
			</button>
			<button
				type="button"
				onclick={oncancel}
				class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
			>
				Cancel
			</button>
		</div>
	</div>

	<aside class="min-w-0">
		<div class="sticky top-0 rounded-lg border border-gray-200 bg-white p-4">
			<h3 class="mb-3 text-sm font-medium text-gray-700">
				{frozen ? 'What it holds' : 'What these rules would hold'}
			</h3>
			{#if shownStats}
				<SampleStatsView stats={shownStats} />
			{:else if previewError}
				<p class="text-sm text-red-600">{previewError}</p>
			{:else}
				<p class="text-sm text-gray-400">Counting…</p>
			{/if}
		</div>
	</aside>
</form>
