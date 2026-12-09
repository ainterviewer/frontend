<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { toast } from 'svelte-sonner';

	import { browser } from '$app/environment';
	import { page } from '$app/state';
	import { Projects } from '$lib/api';
	import type {
		ContentError,
		ExternalParam,
		LocalizedInterviewGuide,
		ProjectLanguage
	} from '$lib/api/types.gen';
	import { bindGuide } from '$lib/collab/bindGuide.svelte';
	import CollabPill from '$lib/collab/CollabPill.svelte';
	import { acquireContentSession, presenceUser } from '$lib/collab/contentSession.svelte';
	import { presence } from '$lib/collab/presence.svelte';
	import HoverInfo from '$lib/components/HoverInfo.svelte';
	import PreviewBadge from '$lib/components/PreviewBadge.svelte';
	import { validateGuideConditions } from '$lib/guide/conditions';
	import { countUntranslated, pick } from '$lib/guide/localized';
	import { addLocalSections, localQuestion, mapToLocal, newSection } from '$lib/guide/normalize';
	import { renderLocal } from '$lib/guide/render';
	import type { GuideQuestion } from '$lib/guide/types';
	import { hasPreview } from '$lib/preview';
	import { getGuideStore } from '$lib/stores/guideStore.svelte';
	import { hasErrorCode } from '$lib/utils/errors';
	import { toastApiError } from '$lib/utils/toast';

	import {
		editingConsent,
		editingWelcome,
		exportSetupJson,
		exportSetupPdf,
		type SetupParts,
		syncedForPublish,
		translateMissing
	} from '../editorActions';
	import type { PdfToggles } from '../exportPdf';
	import ExportPdfModal from '../ExportPdfModal.svelte';
	import SetupActionBar from '../SetupActionBar.svelte';
	import TranslationBanner from '../TranslationBanner.svelte';
	import BulkSettingsModal from './BulkSettingsModal.svelte';
	import GenerateModal from './GenerateModal.svelte';
	import InsertHere from './InsertHere.svelte';
	import InterviewGuideFlow from './InterviewGuideFlow.svelte';
	import InterviewGuideSidebar from './InterviewGuideSidebar.svelte';
	import { outlineEntryAt, outlineEntryOf, outlineEntryOfHash } from './outlinePosition';
	import SortableSection from './SortableSection.svelte';
	import TextField from './TextField.svelte';

	let {
		guide: initialGuide,
		lang,
		projectName = '',
		availableLanguages = [],
		externalParams = [],
		initialErrors
	}: {
		guide: LocalizedInterviewGuide | null;
		/** Why the guide is invalid as loaded, until the server says. */
		initialErrors?: ContentError[];
		lang: string;
		projectName?: string;
		availableLanguages?: ProjectLanguage[];
		externalParams?: ExternalParam[];
	} = $props();

	const guideStore = getGuideStore();

	// State
	let exporting = $state(false);
	let translating = $state(false);

	function applyGuide(next: LocalizedInterviewGuide | null) {
		const mapped = mapToLocal(next ?? {});
		if (mapped.sections.length === 0) {
			const section = newSection();
			mapped.sections.push(section);
			mapped.questions[section.id] = [];
		}

		// Initialize the shared store
		guideStore.localSections = mapped.sections;
		guideStore.localQuestions = mapped.questions;
		guideStore.top = mapped.top;
	}

	// What the page was rendered with, until the shared doc has synced and
	// replaces it (see `bindGuide`). Read-only until then.
	// svelte-ignore state_referenced_locally
	applyGuide(initialGuide);

	let projectId = $state(page.params.project_id ?? '');

	// Everyone with the guide open edits one shared doc, saved as they type:
	// there is no Save. Viewers see it live and cannot change it.
	const canEdit =
		page.data.user?.scope === 'admin' ||
		page.data.permissions?.role === 'editor' ||
		page.data.permissions?.role === 'admin';
	const session = acquireContentSession(
		projectId,
		'guide',
		presenceUser(page.data.user),
		// svelte-ignore state_referenced_locally
		initialErrors
	);
	onDestroy(() => session.release());
	const unbind = bindGuide({
		session,
		store: guideStore,
		languages: () => availableLanguages.map((l: ProjectLanguage) => l.code),
		externalParams: () => externalParams,
		onLoad: () => {
			// A doc with no sections gets one to start from, as a new guide did.
			if (canEdit && guideStore.localSections.length === 0) addSection();
		}
	});
	onDestroy(unbind);
	let editable = $derived(canEdit && session.loaded && session.status !== 'refused');

	// Conditions that read a later question or a removed option: marked as they
	// happen, since nothing waits for a Save to check them any more.
	$effect(() => {
		guideStore.invalidConditionQuestionIds = validateGuideConditions(
			guideStore.localSections,
			guideStore.localQuestions
		).invalidQuestionIds;
	});

	// The blocks presence is reported by: what the editor gives an element id.
	function isBlock(id: string) {
		return (
			['framing', 'introduction', 'outro', 'timed_messages'].includes(id) ||
			guideStore.localSections.some((s) => s.id === id) ||
			Object.values(guideStore.localQuestions).some((qs) => qs.some((q) => q.id === id))
		);
	}

	let languageName = $derived(
		availableLanguages.find((l: ProjectLanguage) => l.code === lang)?.name ?? lang
	);
	let defaultLanguageName = $derived(
		availableLanguages.find((l: ProjectLanguage) => l.code === guideStore.defaultLang)?.name ??
			guideStore.defaultLang
	);
	let untranslated = $derived(
		countUntranslated(guideStore.top, guideStore.localSections, guideStore.localQuestions, lang)
	);

	let platformVersion = $derived(page.data.platformVersion?.platform_version ?? null);

	// Modal state
	let showBulkSettingsModal = $state(false);
	let showGenerateGuideModal = $state(false);
	let showGenerateSectionModal = $state(false);
	let showGenerateQuestionModal = $state(false);
	let generatingQuestionSectionId = $state<string | null>(null);
	let showInterviewFlow = $state(false);
	let canViewFlow = $derived(hasPreview(page.data.user, 'interview_flow'));

	// The outline's entries, in page order.
	function outlineIds(): string[] {
		return [
			'framing',
			'introduction',
			'sections',
			...guideStore.localSections.flatMap((s) => [
				s.id,
				...(guideStore.localQuestions[s.id] ?? []).map((q) => q.id)
			]),
			'outro',
			'timed_messages'
		];
	}

	// The outline's current entry. On a full page load the browser has
	// scrolled to the entry the `#` names, which `MARK_HASH_ENTRY` has
	// already marked; the server, which never sees the `#`, marks Framing.
	let activeId = $state((browser && outlineEntryOfHash(location.hash, outlineIds())) || 'framing');
	// An entry followed to (a link, the `#` a page loaded with) or worked in
	// (a field in it focused) stays current until the guide is scrolled from
	// where that left it: Outro may never reach the reading line, and the
	// next entry may pass it with the one followed to.
	let pinnedAt: number | null = null;
	let jumping = false;

	function scroller(): HTMLElement | null {
		return document.querySelector('main');
	}

	function jumpedTo(id: string) {
		activeId = id;
		jumping = true;
		// Once the jump has scrolled: two frames, as scroll events run first.
		requestAnimationFrame(() =>
			requestAnimationFrame(() => {
				jumping = false;
				pinnedAt = scroller()?.scrollTop ?? null;
			})
		);
	}

	function jumpToGuideBlock(id: string) {
		jumpedTo(id);
		document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	onMount(() => {
		if (outlineEntryOfHash(location.hash, outlineIds())) {
			pinnedAt = scroller()?.scrollTop ?? null;
		}
	});

	async function handleGenerateGuide(prompt: string): Promise<boolean> {
		const { data, error } = await Projects.generateGuide({
			path: { project_id: projectId, lang: lang },
			body: { prompt }
		});
		if (error || !data) {
			toastApiError(error, 'Failed to generate guide');
			return false;
		}
		// The server saved it, replacing the guide in every language (the others
		// show as untranslated); it reaches the doc, and this page, from there.
		return true;
	}

	async function handleGenerateSection(prompt: string): Promise<boolean> {
		const { data, error } = await Projects.generateGuideSection({
			path: { project_id: projectId, lang: lang },
			body: { prompt }
		});

		if (error || !data) {
			toastApiError(error, 'Failed to generate section');
			return false;
		}

		addLocalSections([data], guideStore.localSections, guideStore.localQuestions);
		return true;
	}

	async function handleGenerateQuestion(prompt: string): Promise<boolean> {
		const sectionId = generatingQuestionSectionId;
		if (!sectionId) return false;

		const { data, error } = await Projects.generateSectionQuestion({
			path: { project_id: projectId, lang: lang },
			body: { prompt, section_id: sectionId }
		});

		if (error || !data) {
			// The server generates against the saved guide, which a section added
			// since the last save is not in yet.
			if (hasErrorCode(error, 'section_not_found')) {
				toast.error('The new section is still being saved; try again in a moment');
			} else {
				toastApiError(error, 'Failed to generate question');
			}
			return false;
		}

		if (!guideStore.localQuestions[sectionId]) {
			guideStore.localQuestions[sectionId] = [];
		}
		guideStore.localQuestions[sectionId].push(
			localQuestion(data, guideStore.localSections, guideStore.localQuestions)
		);

		generatingQuestionSectionId = null;
		return true;
	}

	function readyToPublish(): boolean {
		return syncedForPublish(session);
	}

	async function translate() {
		translating = true;
		await translateMissing(projectId, lang, languageName);
		translating = false;
	}

	function addTimedMessage() {
		guideStore.top.timed_messages.push({
			id: crypto.randomUUID(),
			message: {},
			time: 0,
			include_in_history: false,
			as_modal: false
		});
	}

	function removeTimedMessage(index: number) {
		guideStore.top.timed_messages.splice(index, 1);
	}

	function addSection(at = guideStore.localSections.length) {
		const section = newSection();
		guideStore.localQuestions[section.id] = [];
		guideStore.localSections.splice(at, 0, section);
	}

	function removeSection(index: number) {
		const section = guideStore.localSections[index];
		if (!section) return;

		const description = pick(section.description, guideStore.languages).trim().split('\n')[0];
		const label =
			description.length > 60
				? `Section ${index + 1}: "${description.slice(0, 60)}\u2026"`
				: description
					? `Section ${index + 1}: "${description}"`
					: `Section ${index + 1}`;
		const questionCount = guideStore.localQuestions[section.id]?.length ?? 0;
		const questionNote = questionCount
			? ` and its ${questionCount} question${questionCount === 1 ? '' : 's'}`
			: '';

		if (
			confirm(
				`Are you sure you want to delete ${label}${questionNote}? It is removed in every language.`
			)
		) {
			const [removed] = guideStore.localSections.splice(index, 1);
			delete guideStore.localQuestions[removed.id];
		}
	}

	let totalQuestions = $derived(
		Object.values(guideStore.localQuestions).reduce((n, qs) => n + qs.length, 0)
	);

	function applyBulkSettings(changes: Partial<GuideQuestion>) {
		let updated = 0;
		for (const section of guideStore.localSections) {
			for (const q of guideStore.localQuestions[section.id] ?? []) {
				Object.assign(q, changes);
				updated++;
			}
		}
		toast.success(`Updated ${updated} question${updated === 1 ? '' : 's'}`);
	}

	let showExportPdfModal = $state(false);

	function rendered() {
		return renderLocal(
			guideStore.top,
			guideStore.localSections,
			guideStore.localQuestions,
			guideStore.languages
		);
	}

	// The guide from this page, as it stands here, the rest from the server.
	const parts: SetupParts = {
		guide: rendered,
		consent: () => editingConsent(projectId, guideStore.languages),
		welcome: () => editingWelcome(projectId, guideStore.languages)
	};

	async function handleExportPdf(toggles: PdfToggles) {
		exporting = true;
		if (await exportSetupPdf(parts, toggles, { projectId, projectName, platformVersion })) {
			showExportPdfModal = false;
		}
		exporting = false;
	}

	function exportJson() {
		return exportSetupJson(parts, platformVersion);
	}

	// Follows the scrolling, re-reading the entries whenever they change.
	$effect(() => {
		const ids = outlineIds();
		const main = scroller();
		if (!main) return;
		const update = () => {
			if (jumping) return;
			if (pinnedAt !== null && Math.abs(main.scrollTop - pinnedAt) < 4) return;
			pinnedAt = null;
			activeId = outlineEntryAt(main, ids) ?? 'framing';
		};
		const onHashChange = () => {
			const id = outlineEntryOfHash(location.hash, ids);
			if (id) jumpedTo(id);
		};
		const idSet = new Set(ids);
		// Focusing may scroll the field into view: pinned once that is done.
		const onFocusIn = (event: FocusEvent) => {
			const id = outlineEntryOf(event.target as Element, idSet, main);
			if (id) jumpedTo(id);
		};
		main.addEventListener('scroll', update, { passive: true });
		main.addEventListener('focusin', onFocusIn);
		window.addEventListener('hashchange', onHashChange);
		return () => {
			main.removeEventListener('scroll', update);
			main.removeEventListener('focusin', onFocusIn);
			window.removeEventListener('hashchange', onHashChange);
		};
	});
</script>

<svelte:window
	onbeforeunload={(e) => {
		// Changes made offline exist only in this tab until it reconnects.
		if (session.status === 'offline' && session.unsaved) {
			e.preventDefault();
			e.returnValue = '';
		}
	}}
/>

<!-- `print-guide` scopes this route's print rules in `app.css`. They shape the
     guide specifically -- hiding its edit affordances, flattening its
     textareas -- and used to be written unscoped, which left them reaching
     into every other printable route. -->
<div class="print-guide">
	<CollabPill {session} invalidLabel="Invalid: fix the guide" />
	<h1 class="page-title">Interview Guide</h1>
	<!-- Wraps instead of squeezing: the description keeps at least 20rem, and
	     once the buttons no longer fit beside it they drop below it. Narrower
	     than one row of buttons, they stack at full width. Sized off this row,
	     not the viewport, as the sidebar takes a varying share of the screen. -->
	<div class="@container mb-6 flex flex-wrap items-center gap-x-8 gap-y-4">
		<p class="min-w-0 flex-1 basis-80 text-gray-600">
			On this page, you can create an interview guide that will be used by AInterviewer to conduct
			the model. The interview guide consists of different components with different settings.
		</p>
		<div class="flex w-full flex-col gap-2 @xl:w-auto @xl:flex-row @xl:flex-wrap">
			{#if canViewFlow}
				<button
					data-tour="flow-viewer"
					class="rounded-full bg-primary/10 px-6 py-2 font-medium whitespace-nowrap text-primary hover:bg-primary/20 disabled:opacity-50"
					onclick={() => (showInterviewFlow = !showInterviewFlow)}
					disabled={totalQuestions === 0}
					title={totalQuestions === 0 ? 'Add a question first' : 'Show the interview flow'}
				>
					<i class="fa-solid fa-diagram-project"></i>
					{showInterviewFlow ? 'Hide flow' : 'View flow'}
					<PreviewBadge />
				</button>
			{/if}
			<button
				data-tour="bulk-settings"
				class="rounded-full bg-gray-100 px-6 py-2 font-medium whitespace-nowrap text-gray-700 hover:bg-gray-200 disabled:opacity-50"
				onclick={() => (showBulkSettingsModal = true)}
				disabled={!editable || totalQuestions === 0}
				title={totalQuestions === 0 ? 'Add a question first' : 'Edit settings for all questions'}
			>
				<i class="fa-solid fa-sliders"></i>
				Bulk settings
			</button>
			<button
				data-tour="generate"
				class="rounded-full bg-secondary px-6 py-2 font-medium whitespace-nowrap text-gray-700 hover:brightness-95"
				onclick={() => (showGenerateGuideModal = true)}
				disabled={!editable}
			>
				<i class="fa-solid fa-wand-magic-sparkles"></i>
				Generate
			</button>
		</div>
	</div>

	{#if canViewFlow && showInterviewFlow}
		<div class="mb-6">
			<InterviewGuideFlow
				sections={guideStore.localSections}
				questions={guideStore.localQuestions}
				languages={guideStore.languages}
				messages={guideStore.top}
				onjump={jumpToGuideBlock}
			/>
		</div>
	{/if}

	<TranslationBanner
		{languageName}
		{defaultLanguageName}
		isDefault={lang === guideStore.defaultLang}
		{untranslated}
		inProgress={availableLanguages.find((l: ProjectLanguage) => l.code === lang)?.in_progress ??
			false}
		{translating}
		disabled={!editable}
		onTranslate={translate}
	/>

	<div class="relative flex items-start gap-8">
		<!-- Navigation Sidebar -->
		<InterviewGuideSidebar
			{activeId}
			onjump={jumpedTo}
			localSections={guideStore.localSections}
			localQuestions={guideStore.localQuestions}
			errors={session.errors}
		/>

		<div class="min-w-0 flex-1 space-y-8">
			<!-- One shared doc: disabled for viewers, and until it has synced so
			     nothing typed is replaced by it. -->
			<fieldset class="min-w-0 space-y-8" disabled={!editable} use:presence={{ session, isBlock }}>
				<!-- Framing -->
				<div
					data-tour="framing"
					id="framing"
					class="scroll-mt-6 rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
				>
					<h3 class="mb-2 text-lg font-medium">Framing</h3>
					<p class="mb-4 text-sm text-gray-500">
						Present the framing of your interview and relevant background information. This is only
						used by the model to help it ask more relevant questions.
					</p>
					<TextField
						multiline
						class="h-32 w-full rounded-md border border-gray-300 p-3 focus:border-primary focus:ring-2 focus:ring-primary"
						placeholder="What the interview is about, for the AIinterviewer's background..."
						text={guideStore.top.framing}
					/>
				</div>

				<!-- Introduction -->
				<div
					data-tour="introduction"
					id="introduction"
					class="scroll-mt-6 rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
				>
					<h3 class="mb-2 text-lg font-medium">Introduction</h3>
					<p class="mb-4 text-sm text-gray-500">
						Write an introduction to your interview. This is the first message the interviewee will
						see in the chat. It cannot be answered, so don't ask anything in it: questions belong in
						the sections.
					</p>
					<TextField
						multiline
						class="h-32 w-full rounded-md border border-gray-300 p-3 focus:border-primary focus:ring-2 focus:ring-primary"
						placeholder="Welcome the interviewee and tell them what to expect..."
						text={guideStore.top.introduction}
					/>
				</div>

				<!-- Sections -->
				<div id="sections" class="scroll-mt-6">
					<h3 class="mb-2 text-lg font-medium">Question sections</h3>
					<p class="mb-4 text-sm text-gray-500">
						Group your questions into multiple relevant sections.
					</p>

					<div class="space-y-6">
						{#each guideStore.localSections as section, sIdx (section.id)}
							<InsertHere
								label="Add section"
								gap={sIdx === 0 ? 1 : 1.5}
								onclick={() => addSection(sIdx)}
							/>
							<SortableSection
								{section}
								dataTour={sIdx === 0 ? 'section' : undefined}
								questions={guideStore.localQuestions[section.id]}
								sectionIndex={sIdx}
								allSections={guideStore.localSections}
								allQuestions={guideStore.localQuestions}
								errors={session.errors}
								onRemove={() => removeSection(sIdx)}
								onGenerateQuestion={() => {
									generatingQuestionSectionId = section.id;
									showGenerateQuestionModal = true;
								}}
							/>
						{/each}
					</div>

					<div class="mt-6 grid grid-cols-2 gap-4">
						<button
							class="flex w-full cursor-pointer items-center justify-center gap-2 rounded border border-gray-300 bg-gray-50 py-4 font-medium text-gray-600 hover:bg-gray-100"
							onclick={() => addSection()}
						>
							<i class="fa-solid fa-plus"></i> Add Section
						</button>
						<button
							class="flex w-full cursor-pointer items-center justify-center gap-2 rounded border border-gray-300 bg-gray-50 py-4 font-medium text-gray-600 hover:bg-gray-100"
							onclick={() => (showGenerateSectionModal = true)}
						>
							<i class="fa-solid fa-wand-magic-sparkles"></i> Generate Section
						</button>
					</div>
				</div>

				<!-- AI Generated Sections -->
				<div
					data-tour="ai-generated-sections"
					class="scroll-mt-6 rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
				>
					<div class="flex items-center gap-3">
						<label class="text-sm font-medium text-gray-700" for="ai-generated-sections">
							AI Generated Sections
						</label>
						<input
							id="ai-generated-sections"
							type="number"
							min="0"
							class="w-20 rounded-md border border-gray-300 p-2 text-sm focus:border-primary focus:ring-2 focus:ring-primary"
							bind:value={guideStore.top.ai_generated_sections}
						/>
						<HoverInfo
							text="Specifies the number of sections that will be automatically generated once the predefined ones are finished."
						/>
					</div>
				</div>

				<!-- Outro -->
				<div
					data-tour="outro"
					id="outro"
					class="scroll-mt-6 rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
				>
					<h3 class="mb-2 text-lg font-medium">Outro</h3>
					<p class="mb-4 text-sm text-gray-500">
						Last message in the interview. It cannot be answered, so don't ask anything in it.
					</p>
					<TextField
						multiline
						class="h-32 w-full rounded-md border border-gray-300 p-3 focus:border-primary focus:ring-2 focus:ring-primary"
						placeholder="Thank the interviewee for taking part..."
						text={guideStore.top.outro}
					/>
				</div>

				<!-- Timed Messages -->
				<div
					data-tour="timed-messages"
					id="timed_messages"
					class="scroll-mt-6 rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
				>
					<h3 class="mb-2 text-lg font-medium">Timed Messages</h3>
					<p class="mb-4 text-sm text-gray-500">
						Schedule messages to be sent to the interviewee during the interview after a specified
						number of seconds.
					</p>

					<div class="space-y-4">
						{#each guideStore.top.timed_messages as tm, i (i)}
							<div class="rounded-md border border-gray-200 bg-gray-50 p-4">
								<div class="mb-3 flex items-center justify-between">
									<span class="text-sm font-medium text-gray-700">Timed Message {i + 1}</span>
									<button
										class="cursor-pointer text-sm text-gray-700 transition-colors hover:text-red-500"
										onclick={() => removeTimedMessage(i)}
										title="Remove timed message"
									>
										<i class="fa-solid fa-trash"></i>
									</button>
								</div>

								<div class="space-y-3">
									<div>
										<label
											class="mb-1 block text-sm font-medium text-gray-600"
											for="tm-message-{i}"
										>
											Message
										</label>
										<TextField
											multiline
											id="tm-message-{i}"
											class="h-20 w-full rounded-md border border-gray-300 p-2 text-sm focus:border-primary focus:ring-2 focus:ring-primary"
											placeholder="What to tell the interviewee at this point..."
											text={tm.message}
										/>
									</div>

									<div>
										<label class="mb-1 block text-sm font-medium text-gray-600" for="tm-time-{i}">
											Time (seconds)
										</label>
										<input
											id="tm-time-{i}"
											type="number"
											min="0"
											class="w-32 rounded-md border border-gray-300 p-2 text-sm focus:border-primary focus:ring-2 focus:ring-primary"
											bind:value={tm.time}
										/>
									</div>

									<div class="flex gap-6">
										<div class="flex gap-2">
											<label
												class="flex cursor-pointer items-center gap-2 text-sm text-gray-700 transition-colors hover:text-primary"
											>
												<input
													class="rounded border-gray-300 text-primary focus:ring-primary"
													type="checkbox"
													bind:checked={tm.include_in_history}
												/>
												Include in history
											</label>
											<HoverInfo
												text="Includes the question in the conversation history. This means that the AInterviewer will have access to the information from this message when asking other questions."
											></HoverInfo>
										</div>
										<div class="flex gap-2">
											<label
												class="flex cursor-pointer items-center gap-2 text-sm text-gray-700 transition-colors hover:text-primary"
											>
												<input
													class="rounded border-gray-300 text-primary focus:ring-primary"
													type="checkbox"
													bind:checked={tm.as_modal}
												/>
												Show as modal
											</label>
											<HoverInfo text="Shows the message in a pop-up instead of in the chat."
											></HoverInfo>
										</div>
									</div>
								</div>
							</div>
						{/each}
					</div>

					<button
						class="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded border border-gray-300 bg-white py-3 text-sm font-medium text-gray-600 hover:bg-gray-50"
						onclick={addTimedMessage}
					>
						<i class="fa-solid fa-plus"></i> Add Timed Message
					</button>
				</div>
			</fieldset>

			<SetupActionBar
				{projectId}
				part="guide"
				errors={session.errors}
				{lang}
				{availableLanguages}
				{exporting}
				onBeforePublish={readyToPublish}
				onExportPdf={() => {
					showExportPdfModal = true;
				}}
				onExportJson={exportJson}
			/>
		</div>
	</div>
</div>

<BulkSettingsModal
	bind:open={showBulkSettingsModal}
	questionCount={totalQuestions}
	onApply={applyBulkSettings}
/>

<ExportPdfModal bind:open={showExportPdfModal} {exporting} onExport={handleExportPdf} />

<GenerateModal
	bind:open={showGenerateGuideModal}
	title="Generate Interview Guide"
	description="Generate a full interview guide from a short brief."
	placeholder="Describe the interview you want to generate..."
	onGenerate={handleGenerateGuide}
/>

<GenerateModal
	bind:open={showGenerateSectionModal}
	title="Generate Question Section"
	description="Generate a new question section based on your description."
	placeholder="Describe the section you want to generate..."
	onGenerate={handleGenerateSection}
/>

<GenerateModal
	bind:open={showGenerateQuestionModal}
	title="Generate Question"
	description="Generate a single question to add to this section."
	placeholder="Describe the question you want to generate..."
	onGenerate={handleGenerateQuestion}
/>
