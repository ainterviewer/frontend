<script lang="ts">
	import { createColumnHelper, createTable } from '@tanstack/svelte-table';
	import { untrack } from 'svelte';
	import { toast } from 'svelte-sonner';

	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Me, Synthesize } from '$lib/api';
	import type {
		ComparisonInterview,
		DemoBudget,
		DemoBudgetItem,
		SynthesizeRequest,
		TestRunPublic
	} from '$lib/api/types.gen';
	import { downloadInterviews } from '$lib/components/interview/download';
	import DownloadDialog from '$lib/components/interview/DownloadDialog.svelte';
	import ModelPicker from '$lib/components/ModelPicker.svelte';
	import DataTable from '$lib/components/table/DataTable.svelte';
	import FacetedFilter from '$lib/components/table/FacetedFilter.svelte';
	import {
		type DataTableFeatures,
		dataTableFeatures,
		matchesSelection,
		NO_PAGINATION,
		sortableText,
		sortableTime
	} from '$lib/components/table/features';
	import { describeModel } from '$lib/content/models';
	import { formatDate, formatDateFull } from '$lib/utils/datetime';
	import { toastApiError } from '$lib/utils/toast';

	import SimulationActionBar from '../SimulationActionBar.svelte';
	import type { PageData } from './$types';

	let isAdmin = $derived(page.data.user?.scope === 'admin');
	let isDemo = $derived(page.data.user?.scope === 'demo');
	const canDeleteRuns = $derived(
		isAdmin || ['editor', 'admin'].includes(page.data.permissions?.role ?? '')
	);

	// A demo user's budgets, counted per user across all of their tests. The
	// limits can differ per user, so they come from the backend along with how
	// much of each is spent. The backend enforces them; its 429 is the backstop
	// when this is stale.
	let demoBudget = $state<DemoBudget | null>(null);
	const DEMO_BUDGET_LABELS: Record<keyof DemoBudget, string> = {
		concurrent: 'running at a time',
		daily: 'started per 24 hours',
		lifetime: 'in total'
	};
	let demoBudgetItems = $derived(
		demoBudget
			? (Object.keys(DEMO_BUDGET_LABELS) as (keyof DemoBudget)[]).map((key) => ({
					key,
					label: DEMO_BUDGET_LABELS[key],
					...(demoBudget as DemoBudget)[key]
				}))
			: []
	);
	// Whatever budget has the least left also caps a single run.
	let maxInterviews = $derived(
		isDemo && demoBudget ? Math.min(50, ...demoBudgetItems.map((item) => item.remaining)) : 50
	);

	async function loadDemoBudget() {
		if (!isDemo) return;
		const { data: budget, error: budgetError } = await Me.getMyDemoBudget();
		if (budgetError) {
			console.error('Failed to load demo budget', budgetError);
			return;
		}
		demoBudget = budget ?? null;
	}

	function demoBudgetError(item: DemoBudgetItem & { label: string }): string {
		return item.remaining === 0
			? `You have used all ${item.limit} of your synthetic interviews ${item.label}.`
			: `You have ${item.remaining} of your ${item.limit} synthetic interviews ${item.label} left.`;
	}

	let { data }: { data: PageData } = $props();

	type TestRun = TestRunPublic;

	/** How many interviewer models one request may compare. */
	const MAX_COMPARED = 5;

	let testRuns = $state<TestRun[]>([]);
	let loading = $state(false);
	let hasLoaded = $state(false);
	let running = $state(false);

	// Form defaults seeded once from the loaded test; deliberately not reactive to prop updates.
	const initialTest = untrack(() => data.test);
	let nInterviews = $state(initialTest.n_interviews ?? 1);
	let delayBeforeAnswers = $state(initialTest.delay_before_answers?.[0] ?? 0);
	let delayBeforeAnswersRandom = $state(initialTest.delay_before_answers?.[1] ?? 0);
	let answeringModel = $state(initialTest.answering_model ?? '');
	// Empty for one run on the project's own agent models; otherwise one run
	// per model, interviewing the same synthetic people, to compare.
	let interviewerModels = $state<string[]>([]);
	let runCount = $derived(Math.max(1, interviewerModels.length));
	let language = $state(initialTest.language ?? page.params.lang);

	// `max` on a number input only limits the spinner, so typed values are
	// checked here. An empty field binds to null, which is not an integer either.
	let nInterviewsError = $derived.by(() => {
		if (!Number.isInteger(nInterviews) || nInterviews < 1) {
			return 'Enter a whole number of at least 1.';
		}
		// Every compared model runs them all, and the budget counts each.
		const total = nInterviews * runCount;
		const exceeded = demoBudgetItems.find((item) => total > item.remaining);
		if (isDemo && exceeded) {
			return runCount > 1
				? `${demoBudgetError(exceeded)} Comparing ${runCount} models runs ${total}.`
				: demoBudgetError(exceeded);
		}
		if (nInterviews > maxInterviews) {
			return `A test can run at most ${maxInterviews} synthetic interviews.`;
		}
		return null;
	});

	let refreshInterval: ReturnType<typeof setInterval>;

	const projectId = $derived(page.params.project_id as string);
	const lang = $derived(page.params.lang);
	const testId = $derived(page.params.test_id as string);

	async function loadTestRuns() {
		loading = true;
		// Runs finishing free up the concurrent budget, so refresh it alongside.
		loadDemoBudget();
		const { data: statusData, error: statusError } = await Synthesize.getTestStatus({
			path: { project_id: projectId, test_id: testId }
		});
		if (statusError) {
			console.error('Failed to load test runs', statusError);
			testRuns = [];
		} else {
			testRuns = (statusData as TestRun[]) || [];
		}
		loading = false;
		hasLoaded = true;
	}

	async function runTest() {
		if (delayBeforeAnswersRandom > delayBeforeAnswers) {
			toast.error('The random delay cannot be greater than the base delay');
			return;
		}

		// The button is disabled while this is set; this guards other callers.
		if (nInterviewsError) {
			toastApiError(nInterviewsError, nInterviewsError);
			return;
		}

		running = true;
		const body: SynthesizeRequest = {
			n_interviews: nInterviews,
			answering_model: answeringModel || null,
			interviewer_models: interviewerModels,
			language,
			delay_before_answers: delayBeforeAnswers
				? [delayBeforeAnswers, delayBeforeAnswersRandom]
				: null
		};

		const { data: started, error: runError } = await Synthesize.runSyntheticTest({
			path: { project_id: projectId, test_id: testId },
			body
		});
		if (runError) {
			// A 429 is the demo limit; its detail says how many are already running.
			toastApiError(runError, 'Failed to run test');
			running = false;
			return;
		}

		await loadTestRuns();
		running = false;
		// A comparison's runs come selected, ready for "Compare".
		const ids = started?.test_run_ids ?? [];
		if (ids.length > 1) table.setRowSelection(Object.fromEntries(ids.map((id) => [id, true])));
	}

	function compareSelected() {
		const ids = table.getSelectedRowIds();
		const query = new URLSearchParams(ids.map((id) => ['run', id]));
		goto(
			resolve(
				`/dashboard/projects/${projectId}/${lang}/tests/simulations/${testId}/runs/compare?${query}`
			)
		);
	}

	let downloadOpen = $state(false);
	let preparingDownload = $state(false);
	let includeUnfinished = $state(true);
	let downloadInterviewsSnapshot = $state<Pick<ComparisonInterview, 'interview_id' | 'status'>[]>(
		[]
	);
	const downloadIds = $derived(
		downloadInterviewsSnapshot
			.filter((interview) => includeUnfinished || interview.status === 'completed')
			.map((interview) => interview.interview_id)
	);

	async function openDownload() {
		const ids = table.getSelectedRowIds();
		if (ids.length === 0 || preparingDownload) return;
		preparingDownload = true;
		const interviews: typeof downloadInterviewsSnapshot = [];
		try {
			// The comparison endpoint accepts up to five runs. Resolve every
			// selected run before opening so a failure never exports a subset.
			for (let offset = 0; offset < ids.length; offset += MAX_COMPARED) {
				const { data: comparison, error } = await Synthesize.compareTestRuns({
					path: { project_id: projectId, test_id: testId },
					query: { run_id: ids.slice(offset, offset + MAX_COMPARED) }
				});
				if (error || !comparison) {
					toastApiError(error, 'Failed to load interviews for download');
					return;
				}
				for (const run of comparison.runs) {
					for (const { interview_id, status } of run.interviews) {
						interviews.push({ interview_id, status });
					}
				}
			}
			downloadInterviewsSnapshot = interviews;
			includeUnfinished = true;
			downloadOpen = true;
		} catch (error) {
			toastApiError(error, 'Failed to load interviews for download');
		} finally {
			preparingDownload = false;
		}
	}

	let deleting = $state(false);
	const selectedHasActiveRuns = $derived(
		testRuns.some(
			(run) =>
				table.getSelectedRowIds().includes(run.id) &&
				(run.status === 'pending' || run.status === 'running')
		)
	);

	async function deleteSelected() {
		const ids = [...table.getSelectedRowIds()];
		if (!canDeleteRuns || deleting || selectedHasActiveRuns || ids.length === 0) return;
		if (
			!confirm(
				`Delete ${ids.length} selected test run${ids.length === 1 ? '' : 's'} and all their interviews? This also deletes related messages and files. This action cannot be undone.`
			)
		)
			return;
		deleting = true;
		try {
			const { error } = await Synthesize.deleteTestRuns({
				path: { project_id: projectId, test_id: testId },
				body: { run_ids: ids }
			});
			if (error) {
				toastApiError(error, 'Failed to delete test runs');
				return;
			}
			// Keep any rows selected while the request was in flight.
			table.setRowSelection(
				Object.fromEntries(
					table
						.getSelectedRowIds()
						.filter((id) => !ids.includes(id))
						.map((id) => [id, true])
				)
			);
			testRuns = testRuns.filter((run) => !ids.includes(run.id));
			toast.success(
				`Deleted ${ids.length} test run${ids.length === 1 ? '' : 's'} and their interviews`
			);
			await loadTestRuns();
		} catch (error) {
			toastApiError(error, 'Failed to delete test runs');
		} finally {
			deleting = false;
		}
	}

	function getStatusClass(status: string) {
		switch (status) {
			case 'running':
				return 'bg-blue-100 text-blue-700';
			case 'completed':
				return 'bg-green-100 text-green-700';
			case 'failed':
				return 'bg-red-100 text-red-700';
			default:
				return 'bg-gray-100 text-gray-700';
		}
	}

	function hasRunningTests() {
		return testRuns.some((run) => run.status === 'running');
	}

	function startAutoRefresh() {
		if (refreshInterval) clearInterval(refreshInterval);
		refreshInterval = setInterval(() => {
			if (hasRunningTests()) {
				loadTestRuns();
			}
		}, 10000);
	}

	$effect(() => {
		loadTestRuns();
		startAutoRefresh();
		return () => {
			if (refreshInterval) clearInterval(refreshInterval);
		};
	});

	/* ---------------------------------------------------------------- table */

	const helper = createColumnHelper<DataTableFeatures, TestRun>();

	const columns = helper.columns([
		helper.accessor((r) => sortableTime(r.created_at), {
			id: 'created_at',
			header: 'Created',
			sortFn: 'basic',
			sortUndefined: 'last',
			meta: { class: 'whitespace-nowrap tabular-nums text-gray-600' }
		}),
		helper.accessor((r) => sortableText(r.language), {
			id: 'language',
			header: 'Language',
			sortFn: 'text',
			sortUndefined: 'last',
			filterFn: matchesSelection,
			meta: { class: 'text-gray-600' }
		}),
		helper.accessor((r) => r.n_interviews ?? 0, {
			id: 'n_interviews',
			header: 'N interviews',
			sortFn: 'basic',
			meta: { class: 'tabular-nums text-gray-600' }
		}),
		helper.accessor((r) => sortableText(r.interviewer_model), {
			id: 'question_model',
			header: 'Interviewer model',
			sortFn: 'text',
			sortUndefined: 'last',
			meta: { class: 'text-gray-600' }
		}),
		helper.accessor((r) => sortableText(r.answering_model), {
			id: 'answering_model',
			header: 'Answering model',
			sortFn: 'text',
			sortUndefined: 'last',
			meta: { class: 'text-gray-600' }
		}),
		helper.accessor((r) => sortableText(r.status), {
			id: 'status',
			header: 'Status',
			sortFn: 'text',
			sortUndefined: 'last',
			filterFn: matchesSelection
		})
	]);

	const table = createTable({
		features: dataTableFeatures,
		columns,
		get data() {
			return testRuns;
		},
		getRowId: (r) => r.id,
		initialState: { pagination: NO_PAGINATION, sorting: [{ id: 'created_at', desc: true }] }
	});

	const columnLabels: Record<string, string> = {
		created_at: 'Created',
		language: 'Language',
		n_interviews: 'N interviews',
		question_model: 'Interviewer model',
		answering_model: 'Answering model',
		status: 'Status'
	};
</script>

<div class="flex min-h-full flex-col pb-32">
	<div class="flex-1">
		<a
			href={resolve(`/dashboard/projects/${projectId}/${lang}/tests/simulations`)}
			class="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-primary"
		>
			<i class="fa-solid fa-arrow-left"></i>
			Back to simulations
		</a>

		<h1 class="page-title">Run</h1>
		<p class="mb-8 text-gray-600">
			Run a number of synthetic interviews to test your interview guide and configuration.
		</p>

		<h2 class="mb-4 text-lg font-medium text-gray-800">Settings</h2>

		<div class="mb-6 space-y-6">
			<!-- Field and limits side by side; the limits drop below on narrow screens.
			     The field column has a fixed width so a long error wraps under the
			     input instead of pushing the limits away. -->
			<div class="flex flex-wrap items-start gap-y-3">
				<div class="w-64">
					<label for="n-interviews" class="mb-1 block text-sm font-medium text-gray-700">
						Number of synthetic interviews
					</label>
					<input
						id="n-interviews"
						type="number"
						bind:value={nInterviews}
						min="1"
						max={maxInterviews}
						step="1"
						aria-invalid={nInterviewsError ? 'true' : undefined}
						aria-describedby={nInterviewsError ? 'n-interviews-error' : undefined}
						class="w-20 rounded focus:ring-primary {nInterviewsError
							? 'border-red-500 focus:border-red-500'
							: 'border-gray-300 focus:border-primary'}"
					/>
					{#if nInterviewsError}
						<p id="n-interviews-error" class="mt-1 flex items-center gap-1.5 text-sm text-red-600">
							<i class="fa-solid fa-circle-exclamation"></i>
							{nInterviewsError}
						</p>
					{/if}
				</div>

				{#if isDemo && demoBudget}
					<div class="w-fit rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
						<p class="flex items-center gap-2 text-sm font-medium text-gray-700">
							<i class="fa-solid fa-circle-info text-gray-400"></i>
							Demo account limits
							<span class="font-normal text-gray-500">&middot; across all of your tests</span>
						</p>
						<dl class="mt-2 flex flex-wrap gap-x-8 gap-y-2">
							{#each demoBudgetItems as item (item.key)}
								<div class="flex flex-col-reverse">
									<dt class="text-xs text-gray-500">
										{item.label} &middot; {item.remaining} left
									</dt>
									<dd
										class="text-lg font-semibold tabular-nums {item.remaining === 0
											? 'text-red-600'
											: 'text-gray-800'}"
									>
										{item.used}<span class="text-sm font-normal text-gray-500">
											/ {item.limit}
										</span>
									</dd>
								</div>
							{/each}
						</dl>
					</div>
				{/if}
			</div>

			{#if isAdmin}
				<div>
					<h3 class="mb-2 text-sm font-medium text-gray-700">Delay before answers</h3>
					<div class="space-y-4">
						<div>
							<label for="delay-before-answers" class="mb-1 block text-sm text-gray-600">
								Delay before the agent answers each question:
							</label>
							<input
								id="delay-before-answers"
								type="number"
								bind:value={delayBeforeAnswers}
								min="0"
								class="w-20 rounded border-gray-300 focus:border-primary focus:ring-primary"
							/>
							<span class="ml-2 text-sm text-gray-600">seconds</span>
						</div>
						<div>
							<label for="delay-random" class="mb-1 block text-sm text-gray-600">
								Random variation in the delay before the agent answers each question:
							</label>
							<input
								id="delay-random"
								type="number"
								bind:value={delayBeforeAnswersRandom}
								min="0"
								class="w-20 rounded border-gray-300 focus:border-primary focus:ring-primary"
							/>
							<span class="ml-2 text-sm text-gray-600">seconds</span>
						</div>
					</div>
				</div>
			{/if}
			{#if data.models && data.models.length > 0}
				<div class="w-96 max-w-full">
					<label for="answering-model" class="mb-1 block text-sm font-medium text-gray-700">
						Answering model
					</label>
					<p class="mb-2 text-xs text-gray-500">Plays the synthetic interviewees.</p>
					<ModelPicker
						id="answering-model"
						models={data.models}
						bind:value={answeringModel}
						label="Answering model"
					/>
				</div>

				<div class="w-96 max-w-full">
					<label for="interviewer-models" class="mb-1 block text-sm font-medium text-gray-700">
						Interviewer models
					</label>
					<p class="mb-2 text-xs text-gray-500">
						Leave empty to use the project's agent models. Choose several to compare them: each runs
						its own interviews with the same synthetic interviewees.
					</p>
					<ModelPicker
						id="interviewer-models"
						models={data.models}
						multiple
						max={MAX_COMPARED}
						bind:values={interviewerModels}
						label="Interviewer models"
						placeholder="The project's agent models"
					/>
				</div>
			{/if}

			<div>
				<label for="interview-language" class="mb-1 block text-sm font-medium text-gray-700">
					Interview language
				</label>
				<select
					id="interview-language"
					bind:value={language}
					class="w-64 rounded border-gray-300 bg-white focus:border-primary focus:ring-primary"
				>
					{#each data.languages as langOption (langOption)}
						<option value={langOption.code}>{langOption.name}</option>
					{/each}
				</select>
			</div>

			<button
				onclick={runTest}
				disabled={running || !!nInterviewsError}
				class="mt-4 rounded bg-primary px-4 py-2 font-medium text-white shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
			>
				{#if running}
					<i class="fas fa-spinner fa-spin mr-2"></i> Running...
				{:else if runCount > 1}
					Run on {runCount} models
				{:else}
					Run test
				{/if}
			</button>
		</div>

		<h2 class="mt-8 mb-4 text-lg font-medium text-gray-800">Test Runs</h2>

		<DataTable
			{table}
			{columnLabels}
			{loading}
			{hasLoaded}
			rowLabel="test run"
			emptyTitle="No test runs yet"
			emptyDescription="Run the test above to create one."
		>
			{#snippet selectionActions()}
				<button
					type="button"
					class="rounded px-2 py-0.5 text-sm font-medium whitespace-nowrap text-primary hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
					disabled={preparingDownload}
					onclick={openDownload}
				>
					<i class="fa-solid {preparingDownload ? 'fa-spinner fa-spin' : 'fa-download'} mr-1"></i>
					{preparingDownload ? 'Loading interviews…' : 'Download interviews'}
				</button>
				<button
					type="button"
					class="rounded px-2 py-0.5 text-sm font-medium whitespace-nowrap text-primary hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
					disabled={table.getSelectedRowIds().length > MAX_COMPARED}
					title={table.getSelectedRowIds().length > MAX_COMPARED
						? `Compare at most ${MAX_COMPARED} runs`
						: 'Read the selected runs side by side'}
					onclick={compareSelected}
				>
					<i class="fa-solid fa-table-columns mr-1"></i> Compare
				</button>
				{#if canDeleteRuns}
					<button
						type="button"
						class="rounded px-2 py-0.5 text-sm font-medium whitespace-nowrap text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
						disabled={deleting || preparingDownload || selectedHasActiveRuns}
						title={selectedHasActiveRuns
							? 'Wait for pending or running test runs to finish before deleting them'
							: 'Delete the selected runs and all their interviews'}
						onclick={deleteSelected}
					>
						<i class="fa-solid {deleting ? 'fa-spinner fa-spin' : 'fa-trash'} mr-1"></i>
						{deleting ? 'Deleting…' : 'Delete'}
					</button>
				{/if}
			{/snippet}

			{#snippet filters()}
				{#if table.getColumn('status')}
					<FacetedFilter title="Status" column={table.getColumn('status')!} />
				{/if}
			{/snippet}

			{#snippet cell(columnId, row)}
				{@const testRun = row.original}
				{#if columnId === 'created_at'}
					<span title={formatDateFull(testRun.created_at)}>
						{formatDate(testRun.created_at)}
					</span>
				{:else if columnId === 'language'}
					{testRun.language}
				{:else if columnId === 'n_interviews'}
					{testRun.n_interviews}
				{:else if columnId === 'question_model'}
					{#if testRun.interviewer_model}
						{@const { provider, name } = describeModel(testRun.interviewer_model)}
						{name} <span class="text-xs text-gray-400">&middot; {provider}</span>
					{:else}
						<span class="text-gray-400">The project's</span>
					{/if}
				{:else if columnId === 'answering_model'}
					{#if testRun.answering_model}{testRun.answering_model}{:else}<span class="text-gray-300">
							&ndash;
						</span>{/if}
				{:else if columnId === 'status'}
					<span
						class="rounded-full px-2 py-0.5 text-xs font-semibold {getStatusClass(testRun.status)}"
					>
						{testRun.status}
					</span>
				{/if}
			{/snippet}
		</DataTable>
	</div>
	<SimulationActionBar current="runs" />
</div>

<DownloadDialog
	bind:open={downloadOpen}
	count={downloadIds.length}
	onDownload={(format, archive) =>
		downloadInterviews(projectId, { interview_ids: downloadIds }, format, archive)}
>
	{#snippet options(downloading)}
		<label class="flex items-center gap-2 text-sm text-gray-700">
			<input
				type="checkbox"
				bind:checked={includeUnfinished}
				disabled={downloading}
				class="rounded border-gray-300 text-primary focus:ring-primary"
			/>
			Include unfinished interviews
		</label>
		<p class="text-xs text-gray-500" aria-live="polite">
			{#if downloadIds.length === 0}
				No {includeUnfinished ? '' : 'completed '}interviews to download in the selected runs.
			{:else}
				Interviews generated so far in the selected runs. Unfinished interviews may have partial
				transcripts.
			{/if}
		</p>
	{/snippet}
</DownloadDialog>
