<script lang="ts">
	import { toast } from 'svelte-sonner';

	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Projects } from '$lib/api';
	import type {
		CompletionRedirects,
		ExternalParam,
		InterviewConfig,
		ProbingStrategy
	} from '$lib/api/types.gen';
	import type { PreviewFeature } from '$lib/api/types.gen';
	import PreviewBadge from '$lib/components/PreviewBadge.svelte';
	import { contentRevision, saveWithRevision } from '$lib/content/revision.svelte';
	import { canManageIntegrations } from '$lib/integrations';
	import { hasPreview } from '$lib/preview';
	import { hasErrorCode } from '$lib/utils/errors';
	import { toastApiError } from '$lib/utils/toast';

	import type { PageData } from './$types';
	import ProjectWebhooks from './ProjectWebhooks.svelte';

	let { data }: { data: PageData } = $props();

	let projectId = $derived(page.params.project_id as string);
	let lang = $derived(page.params.lang);
	let user = $derived(page.data.user);
	// Speech goes somewhere this deployment allows in test interviews only:
	// with audio on, the project cannot be published (app/distribution.py).
	let speechTestOnly = $derived(!!page.data.instance?.speech_test_only);
	// Webhooks are managed by the folder's admins (app/api/dashboard/integrations.py).
	let folderId = $derived(page.data.project?.folder_id);
	let showWebhooks = $derived(
		!!folderId && canManageIntegrations(user, page.data.permissions?.role)
	);

	// Advanced settings state
	let advancedOpen = $state(false);
	let savingParams = $state(false);

	// Interview config state
	const probingOptions: { value: ProbingStrategy; label: string }[] = [
		{ value: 'standard', label: 'Standard' },
		{ value: 'dice_master_to_one_probe', label: 'DICE: master to one probe' },
		{ value: 'dice_ensemble_to_master_probe', label: 'DICE: ensemble to master probe' },
		{
			value: 'dice_master_to_ensemble_to_one_probe',
			label: 'DICE: master to ensemble to one probe'
		}
	];

	const configToggles: {
		key: 'with_consent' | 'with_welcome' | 'with_audio' | 'block_paste';
		label: string;
		description: string;
		preview_feature?: PreviewFeature;
	}[] = [
		{
			key: 'with_consent',
			label: 'Ask for consent',
			description: 'Show the consent message users must accept before starting the interview.'
		},
		{
			key: 'with_welcome',
			label: 'Show welcome message',
			description: 'Display the welcome message before the interview begins.'
		},
		{
			key: 'with_audio',
			label: 'Allow audio answers',
			description:
				'Let respondents record answers as audio messages, which are transcribed before being sent to the AInterviewer.',
			preview_feature: 'audio'
		},
		{
			key: 'block_paste',
			label: 'Block pasting into answers',
			description:
				"Stop respondents from pasting or dragging text into their answers, and turn off the browser's suggestions there. Either way, the transcript and the export show where respondents copied text from the conversation or left the page while answering, and where they pasted or dragged text in, or tried to."
		}
	];

	// What the editable copies below are seeded from, each through a `$derived`
	// of its own rather than read off `data` in the effect. `data` is a new
	// object whenever any load above this page re-runs, and an effect that read
	// it would re-seed on that too, discarding whatever the reader had typed
	// but not saved. A `$derived` only passes a change on when the value is a
	// different one: a project switch, or a reload of this page's own data.
	//
	// A save does not reload. Each form already holds what it saved, and a
	// reload would hand all three forms new objects, re-seeding the two that
	// were not saved and dropping their unsaved edits -- along with anything
	// typed into the saved one while its request was out.
	const loadedConfig = $derived(data.config);
	const loadedConfigRevision = $derived(data.configRevision);
	const loadedExternalParams = $derived(data.external_params);
	const loadedRedirects = $derived(data.redirects);

	let savingConfig = $state(false);
	// The revision the settings on screen were loaded at, for the save's If-Match.
	$effect(() => contentRevision.set(projectId, 'settings', loadedConfigRevision));
	// svelte-ignore state_referenced_locally
	// eslint-disable-next-line svelte/prefer-writable-derived -- nested form bindings need deeply reactive state
	let config: InterviewConfig = $state(structuredClone(data.config ?? {}));
	// SvelteKit reuses this page when switching projects from the header.
	// Refresh editable copies when their loaded data changes too.
	$effect(() => {
		config = structuredClone(loadedConfig ?? {});
	});

	function toggleProbing(strategy: ProbingStrategy, checked: boolean) {
		const current = config.probing_strategy ?? [];
		if (checked) {
			if (!current.includes(strategy)) config.probing_strategy = [...current, strategy];
		} else {
			config.probing_strategy = current.filter((s) => s !== strategy);
		}
	}

	async function saveConfig() {
		savingConfig = true;
		// A draft change like the rest of the setup: it reaches respondents
		// when published.
		const { error } = await saveWithRevision(projectId, 'settings', 'the settings', (headers) =>
			Projects.createInterviewConfig({
				path: { project_id: projectId },
				body: config,
				headers
			})
		);
		if (hasErrorCode(error, 'stale_revision')) {
			// Left to the overwrite/reload prompt saveWithRevision showed.
		} else if (error) {
			toastApiError(error, 'Failed to save interview configuration');
		} else {
			// saveWithRevision has taken the new revision, and the publish bar
			// refetches its status on that.
			toast.success('Interview configuration saved');
		}
		savingConfig = false;
	}

	function createEmptyParam(): ExternalParam {
		return {
			name: '',
			type: 'str',
			required: false,
			default: null,
			options: null,
			description: null
		};
	}

	// svelte-ignore state_referenced_locally
	// eslint-disable-next-line svelte/prefer-writable-derived -- parameter edits and array mutations need deeply reactive state
	let externalParams: ExternalParam[] = $state(structuredClone(data.external_params ?? []));
	$effect(() => {
		externalParams = structuredClone(loadedExternalParams ?? []);
	});

	const paramCount = $derived(externalParams.length);

	function addParam() {
		externalParams.push(createEmptyParam());
	}

	function removeParam(index: number) {
		externalParams.splice(index, 1);
	}

	// Saved as soon as it is toggled: it is one flag, and it decides whether
	// the project's own link takes respondents at all. Derived so a reload of
	// the page data resets it; set by hand while a save is in flight.
	let experimentOnly = $derived(data.experiment_only);
	let savingExperimentOnly = $state(false);

	async function saveExperimentOnly(value: boolean) {
		experimentOnly = value;
		savingExperimentOnly = true;
		const { error } = await Projects.setProjectExperimentOnly({
			path: { project_id: projectId },
			body: { experiment_only: value }
		});
		if (error) {
			experimentOnly = !value;
			toastApiError(error, 'Failed to save the setting');
		} else {
			toast.success(
				value
					? 'Only experiments can send respondents to this project now'
					: 'This project takes respondents from its own link again'
			);
		}
		savingExperimentOnly = false;
	}

	// How an interview ended, and where its respondent goes. The security
	// check's endings are never redirected, so they have no field.
	const REDIRECT_OUTCOMES = [
		{
			key: 'complete',
			label: 'Completed',
			help: 'The respondent went through the whole interview.'
		},
		{
			key: 'screened',
			label: 'Screened out',
			help: 'A condition in the guide ended the interview early, including declined consent.'
		}
	] as const;

	function redirectsFrom(stored: CompletionRedirects | null | undefined): CompletionRedirects {
		return { complete: null, screened: null, delay_seconds: 5, ...stored };
	}

	// svelte-ignore state_referenced_locally
	// eslint-disable-next-line svelte/prefer-writable-derived -- nested form bindings need deeply reactive state
	let redirects: CompletionRedirects = $state(redirectsFrom(data.redirects));
	$effect(() => {
		redirects = redirectsFrom(loadedRedirects);
	});
	let savingRedirects = $state(false);

	async function saveRedirects() {
		savingRedirects = true;
		const sent = $state.snapshot(redirects);
		const { data: saved, error } = await Projects.replaceRedirects({
			path: { project_id: projectId },
			body: sent
		});
		if (error) {
			toastApiError(error, 'Failed to save the redirects');
		} else {
			// The server's copy has its URLs trimmed. Shown only if the form is as
			// it was sent: an edit made while the save was out is the reader's
			// next change, not something to overwrite.
			if (saved && JSON.stringify($state.snapshot(redirects)) === JSON.stringify(sent)) {
				redirects = redirectsFrom(saved);
			}
			toast.success('Redirects saved');
		}
		savingRedirects = false;
	}

	async function saveExternalParams() {
		savingParams = true;
		const { error } = await Projects.updateExternalParams({
			path: { project_id: projectId },
			body: { params: externalParams }
		});
		if (error) {
			toastApiError(error, 'Failed to save external parameters');
		} else {
			toast.success('External parameters saved');
		}
		savingParams = false;
	}

	const steps = $derived([
		{
			number: 1,
			title: 'Consent',
			description: 'Configure the consent message users must accept before starting the interview.',
			href: `/dashboard/projects/${projectId}/${lang}/setup/consent`,
			icon: 'fa-solid fa-file-signature',
			isConfigured: !!(data.consent?.title || data.consent?.text),
			preview: data.consent?.title || null
		},
		{
			number: 2,
			title: 'Welcome',
			description:
				'Set up the welcome message, video, and contact information shown before the interview begins.',
			href: `/dashboard/projects/${projectId}/${lang}/setup/welcome`,
			icon: 'fa-solid fa-handshake',
			isConfigured: !!(data.welcome?.title || data.welcome?.text),
			preview: data.welcome?.title || null
		},
		{
			number: 3,
			title: 'Interview Guide',
			description:
				'Create the interview structure with framing, introduction, questions, and outro.',
			href: `/dashboard/projects/${projectId}/${lang}/setup/guide`,
			icon: 'fa-solid fa-clipboard-question',
			// A new project's guide already holds one section with one blank
			// question for the editor to fill in, so a section alone says nothing:
			// it takes words, in the introduction or in a question.
			isConfigured: !!(
				data.guide?.introduction?.trim() ||
				data.guide?.question_sections?.some((section) =>
					section.questions.some((question) => question.main_question.trim())
				)
			),
			preview: data.guide?.introduction
				? data.guide.introduction.slice(0, 60) + (data.guide.introduction.length > 60 ? '...' : '')
				: null
		}
	]);

	const completedCount = $derived(steps.filter((s) => s.isConfigured).length);
	const progressPercent = $derived(Math.round((completedCount / steps.length) * 100));
</script>

<div class="max-w-4xl">
	<h1 class="page-title">Setup</h1>
	<p class="mt-2 text-gray-600">
		Configure your interview in three steps. Complete each section to prepare your interview for
		distribution.
	</p>

	<!-- Progress indicator -->
	<div class="mt-6 mb-8">
		<div class="mb-2 flex items-center justify-between text-sm">
			<span class="font-medium text-gray-700">{completedCount} of {steps.length} completed</span>
			<span class="text-gray-500">{progressPercent}%</span>
		</div>
		<div class="h-2 w-full overflow-hidden rounded-full bg-gray-200">
			<div
				class="h-full rounded-full bg-primary transition-all duration-300"
				style="width: {progressPercent}%"
			></div>
		</div>
	</div>

	<!-- Steps -->
	<div class="space-y-4">
		{#each steps as step (step.number)}
			<!-- eslint-disable svelte/no-navigation-without-resolve -- step.href is built from project route templates -->
			<a
				href={step.href}
				class="group flex items-start gap-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-all hover:border-primary/30 hover:shadow-md"
			>
				<!-- Step number / status -->
				<div
					class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors"
					class:bg-primary={step.isConfigured}
					class:text-white={step.isConfigured}
					class:bg-gray-100={!step.isConfigured}
					class:text-gray-500={!step.isConfigured}
				>
					{#if step.isConfigured}
						<i class="fa-solid fa-check"></i>
					{:else}
						<span class="text-sm font-semibold">{step.number}</span>
					{/if}
				</div>

				<!-- Content -->
				<div class="min-w-0 flex-1">
					<div class="flex items-center gap-2">
						<i class="{step.icon} text-gray-500"></i>
						<h3 class="font-semibold text-gray-900">{step.title}</h3>
						{#if step.isConfigured}
							<span
								class="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700"
							>
								Configured
							</span>
						{:else}
							<span
								class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700"
							>
								Not configured
							</span>
						{/if}
					</div>
					<p class="mt-1 text-sm text-gray-600">{step.description}</p>
					{#if step.preview}
						<p class="mt-2 truncate text-sm text-gray-400 italic">"{step.preview}"</p>
					{/if}
				</div>

				<!-- Arrow -->
				<div
					class="flex h-10 w-10 shrink-0 items-center justify-center text-gray-300 transition-colors group-hover:text-primary"
				>
					<i class="fa-solid fa-chevron-right"></i>
				</div>
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{/each}
	</div>

	<!-- Advanced Settings -->
	<div class="mt-8 rounded-lg border border-gray-200 bg-white shadow-sm">
		<button
			type="button"
			onclick={() => (advancedOpen = !advancedOpen)}
			class="flex w-full items-center justify-between p-5 text-left"
		>
			<div class="flex items-center gap-3">
				<i class="fa-solid fa-gear text-gray-500"></i>
				<h2 class="text-lg font-semibold text-gray-900">Advanced Settings</h2>
				{#if paramCount > 0}
					<span class="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
						{paramCount}
						{paramCount === 1 ? 'param' : 'params'}
					</span>
				{/if}
			</div>
			<i
				class="fa-solid fa-chevron-down text-gray-400 transition-transform duration-200"
				class:rotate-180={advancedOpen}
			></i>
		</button>

		{#if advancedOpen}
			<div class="border-t border-gray-200 p-6">
				<!-- Interview configuration -->
				<h3 class="text-sm font-semibold text-gray-900">Interview configuration</h3>
				<p class="mt-1 mb-4 text-sm text-gray-600">
					Control which features are enabled for this interview.
				</p>

				<div class="space-y-3">
					{#each configToggles as toggle (toggle.key)}
						{#if toggle.preview_feature && !hasPreview(user, toggle.preview_feature)}{:else}
							<label class="flex items-start gap-3">
								<input
									type="checkbox"
									bind:checked={config[toggle.key]}
									class="mt-0.5 rounded border-gray-300 text-primary focus:ring-blue-500"
								/>
								<span class="min-w-0">
									<span class="block text-sm font-medium text-gray-700">
										{toggle.label}
										{#if toggle.preview_feature}<PreviewBadge />{/if}
									</span>
									<span class="block text-xs text-gray-500">{toggle.description}</span>
									{#if toggle.key === 'with_audio' && speechTestOnly}
										<span class="mt-1 block text-xs text-amber-800">
											<i class="fa-solid fa-flask mr-1"></i>
											For test interviews only: recordings may not be sent to the speech service from
											respondents' interviews. Test interviews can use it, but the project cannot be published
											while it is on.
										</span>
									{/if}
								</span>
							</label>
						{/if}
					{/each}
				</div>

				{#if hasPreview(user, 'probing')}
					<div class="mt-5">
						<span class="block text-sm font-medium text-gray-700">
							Probing strategy <PreviewBadge />
						</span>
						<p class="mb-2 text-xs text-gray-500">
							Select which probing strategies are available for this interview.
						</p>
						<div class="space-y-2">
							{#each probingOptions as option (option.value)}
								<label class="flex items-center gap-2 text-sm text-gray-700">
									<input
										type="checkbox"
										checked={config.probing_strategy?.includes(option.value) ?? false}
										onchange={(e) => toggleProbing(option.value, e.currentTarget.checked)}
										class="rounded border-gray-300 text-primary focus:ring-blue-500"
									/>
									{option.label}
								</label>
							{/each}
						</div>
					</div>
				{/if}

				<div class="mt-4 flex justify-end">
					<button
						type="button"
						onclick={saveConfig}
						disabled={savingConfig}
						class="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-dark disabled:cursor-not-allowed disabled:opacity-50"
					>
						Save configuration
					</button>
				</div>

				<hr class="my-6 border-gray-200" />

				<h3 class="text-sm font-semibold text-gray-900">Distribution</h3>
				<label class="mt-3 flex items-start gap-3">
					<input
						type="checkbox"
						checked={experimentOnly}
						onchange={(e) => saveExperimentOnly(e.currentTarget.checked)}
						disabled={savingExperimentOnly}
						class="mt-0.5 rounded border-gray-300 text-primary focus:ring-blue-500"
					/>
					<span class="min-w-0">
						<span class="block text-sm font-medium text-gray-700">
							Only take respondents through experiments
						</span>
						<span class="block text-xs text-gray-500">
							The project's own link stops taking new respondents; only an experiment that assigns
							someone here can send them. Use it for projects that are arms of an experiment, so
							nobody can choose their arm by using the project's link. Test interviews are not
							affected.
						</span>
					</span>
				</label>

				<hr class="my-6 border-gray-200" />

				<h3 class="text-sm font-semibold text-gray-900">External parameters</h3>
				<p class="mt-1 mb-4 text-sm text-gray-600">
					Define URL query parameters that will be validated and captured when respondents access
					the interview link.
				</p>

				{#if externalParams.length > 0}
					<div class="space-y-4">
						{#each externalParams as param, i (param)}
							<div class="rounded-lg border border-gray-200 bg-gray-50 p-4">
								<div class="mb-3 flex items-center justify-between">
									<span class="text-sm font-medium text-gray-700">Parameter {i + 1}</span>
									<button
										type="button"
										onclick={() => removeParam(i)}
										class="rounded p-1 text-gray-400 transition-colors hover:text-red-500"
										title="Remove parameter"
									>
										<i class="fa-solid fa-trash-can text-sm"></i>
									</button>
								</div>

								<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
									<!-- Name -->
									<div>
										<label
											for="param-name-{i}"
											class="mb-1 block text-xs font-medium text-gray-600"
										>
											Name *
										</label>
										<input
											id="param-name-{i}"
											type="text"
											bind:value={param.name}
											placeholder="e.g. respondent_id"
											required
											class="w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
										/>
									</div>

									<!-- Type -->
									<div>
										<label
											for="param-type-{i}"
											class="mb-1 block text-xs font-medium text-gray-600"
										>
											Type
										</label>
										<select
											id="param-type-{i}"
											bind:value={param.type}
											class="w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
										>
											<option value="str">String</option>
											<option value="int">Integer</option>
											<option value="float">Float</option>
											<option value="bool">Boolean</option>
											<option value="enum">Enum</option>
										</select>
									</div>

									<!-- Default -->
									<div>
										<label
											for="param-default-{i}"
											class="mb-1 block text-xs font-medium text-gray-600"
										>
											Default
										</label>
										<input
											id="param-default-{i}"
											type="text"
											value={param.default ?? ''}
											oninput={(e) => {
												const val = e.currentTarget.value;
												param.default = val === '' ? null : val;
											}}
											placeholder="Optional"
											class="w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
										/>
									</div>

									<!-- Description -->
									<div class="sm:col-span-2">
										<label
											for="param-desc-{i}"
											class="mb-1 block text-xs font-medium text-gray-600"
										>
											Description
										</label>
										<input
											id="param-desc-{i}"
											type="text"
											value={param.description ?? ''}
											oninput={(e) => {
												const val = e.currentTarget.value;
												param.description = val === '' ? null : val;
											}}
											placeholder="What is this parameter for?"
											class="w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
										/>
									</div>

									<!-- Required -->
									<div class="flex items-end">
										<label class="flex items-center gap-2 text-sm text-gray-700">
											<input
												type="checkbox"
												bind:checked={param.required}
												class="rounded border-gray-300 text-primary focus:ring-blue-500"
											/>
											Required
										</label>
									</div>
								</div>

								<!-- Options (only for enum type) -->
								{#if param.type === 'enum'}
									<div class="mt-3">
										<label
											for="param-options-{i}"
											class="mb-1 block text-xs font-medium text-gray-600"
										>
											Options (comma-separated)
										</label>
										<input
											id="param-options-{i}"
											type="text"
											value={param.options?.join(', ') ?? ''}
											oninput={(e) => {
												const val = e.currentTarget.value;
												param.options =
													val.trim() === ''
														? null
														: val
																.split(',')
																.map((s) => s.trim())
																.filter(Boolean);
											}}
											placeholder="e.g. option1, option2, option3"
											class="w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
										/>
									</div>
								{/if}
							</div>
						{/each}
					</div>
				{:else}
					<div class="rounded-lg border border-dashed border-gray-300 p-6 text-center">
						<i class="fa-solid fa-link text-2xl text-gray-300"></i>
						<p class="mt-2 text-sm text-gray-500">No external parameters configured.</p>
					</div>
				{/if}

				<div class="mt-4 flex items-center justify-between">
					<button
						type="button"
						onclick={addParam}
						class="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
					>
						<i class="fa-solid fa-plus"></i>
						Add parameter
					</button>

					<button
						type="button"
						onclick={saveExternalParams}
						disabled={savingParams}
						class="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-dark disabled:cursor-not-allowed disabled:opacity-50"
					>
						Save
					</button>
				</div>

				<hr class="my-6 border-gray-200" />

				<h3 class="text-sm font-semibold text-gray-900">Redirect when the interview ends</h3>
				<p class="mt-1 mb-4 text-sm text-gray-600">
					Send respondents on to another page when their interview ends, such as the return links a
					survey panel gives you. Use <code class="rounded bg-gray-100 px-1">{'{{ name }}'}</code> to
					put an external parameter's value in the URL. Distributed interviews are redirected, and tests
					only when started from a shared test link set to follow these redirects. Changes apply at once,
					to interviews already running too.
				</p>

				<div class="space-y-3">
					{#each REDIRECT_OUTCOMES as outcome (outcome.key)}
						<div>
							<label
								for="redirect-{outcome.key}"
								class="mb-1 block text-xs font-medium text-gray-600"
							>
								{outcome.label}
							</label>
							<input
								id="redirect-{outcome.key}"
								type="url"
								value={redirects[outcome.key] ?? ''}
								oninput={(e) => {
									const val = e.currentTarget.value.trim();
									redirects[outcome.key] = val === '' ? null : val;
								}}
								placeholder={'https://panel.example.com/' + outcome.key + '?id={{ respondent_id }}'}
								class="w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
							/>
							<p class="mt-1 text-xs text-gray-500">{outcome.help}</p>
						</div>
					{/each}

					<div class="max-w-xs">
						<label for="redirect-delay" class="mb-1 block text-xs font-medium text-gray-600">
							Delay (seconds)
						</label>
						<input
							id="redirect-delay"
							type="number"
							min="0"
							max="60"
							bind:value={redirects.delay_seconds}
							class="w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
						/>
						<p class="mt-1 text-xs text-gray-500">
							How long the closing message stays up before the redirect.
						</p>
					</div>
				</div>

				<div class="mt-4 flex justify-end">
					<button
						type="button"
						onclick={saveRedirects}
						disabled={savingRedirects}
						class="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-dark disabled:cursor-not-allowed disabled:opacity-50"
					>
						Save
					</button>
				</div>

				{#if showWebhooks && folderId}
					<hr class="my-6 border-gray-200" />

					<h3 class="text-sm font-semibold text-gray-900">Webhooks <PreviewBadge /></h3>
					<ProjectWebhooks {projectId} {folderId} />
				{/if}
			</div>
		{/if}
	</div>

	<!-- Quick actions -->
	{#if completedCount === steps.length}
		<div class="mt-8 rounded-lg border border-green-200 bg-green-50 p-4">
			<div class="flex items-center gap-3">
				<div class="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
					<i class="fa-solid fa-circle-check text-lg text-green-600"></i>
				</div>
				<div>
					<h3 class="font-semibold text-green-800">Setup complete!</h3>
					<p class="text-sm text-green-700">
						Your interview is ready. You can now test it or start distributing.
					</p>
				</div>
			</div>
			<div class="mt-4 flex gap-3">
				<a
					href={resolve(`/dashboard/projects/${projectId}/${lang}/tests/simulations`)}
					class="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-gray-300 hover:bg-gray-50"
				>
					<i class="fa-solid fa-flask-vial"></i>
					Run tests
				</a>
				<a
					href={resolve(`/dashboard/projects/${projectId}/${lang}/distribution`)}
					class="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-dark"
				>
					<i class="fa-solid fa-paper-plane"></i>
					Distribute
				</a>
			</div>
		</div>
	{:else}
		<div class="mt-8 rounded-lg border border-gray-200 bg-gray-50 p-4">
			<p class="text-sm text-gray-600">
				<i class="fa-solid fa-circle-info mr-2 text-gray-400"></i>
				Complete all setup steps to unlock testing and distribution.
			</p>
		</div>
	{/if}
</div>
