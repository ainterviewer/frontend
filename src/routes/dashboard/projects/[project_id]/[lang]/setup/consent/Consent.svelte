<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { toast } from 'svelte-sonner';

	import { page } from '$app/state';
	import { Projects } from '$lib/api';
	import type {
		ConsentAttachmentPublic,
		ContentError,
		LocalizedConsent,
		ProjectLanguage
	} from '$lib/api/types.gen';
	import { bindFlat } from '$lib/collab/bindFlat.svelte';
	import CollabPill from '$lib/collab/CollabPill.svelte';
	import { acquireContentSession, presenceUser } from '$lib/collab/contentSession.svelte';
	import { presence } from '$lib/collab/presence.svelte';
	import { ConsentModal } from '$lib/components/modals';
	import ConsentPreview from '$lib/components/preview/ConsentPreview.svelte';
	import {
		editorAttachmentLink,
		editorAttachmentLinks,
		formatBytes
	} from '$lib/consentAttachments';
	import { isUntranslated, pick } from '$lib/guide/localized';
	import { isolate, textDir } from '$lib/respondentText';
	import { toastApiError } from '$lib/utils/toast';

	import {
		editingGuide,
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

	interface Props {
		initialData?: LocalizedConsent | null;
		availableLanguages?: ProjectLanguage[];
		projectName?: string;
		/** Why the part is invalid as loaded, until the server says. */
		initialErrors?: ContentError[];
	}

	let {
		initialData = null,
		availableLanguages: initialAvailableLanguages = [],
		projectName = 'Interview Guide',
		initialErrors
	}: Props = $props();

	// The project a page is for never changes under it: `+page.svelte` keys this
	// component on the project and the language.
	const projectId = page.params.project_id ?? '';
	let language = $derived(page.params.lang ?? '');
	let platformVersion = $derived(page.data.platformVersion?.platform_version ?? null);
	// The consent in every language; this page edits `language`'s text.
	// svelte-ignore state_referenced_locally
	let consent = $state({
		title: { ...(initialData?.title ?? {}) },
		text: { ...(initialData?.text ?? {}) }
	});
	let showFullscreenModal = $state(false);
	let exporting = $state(false);
	const availableLanguages = $derived<ProjectLanguage[]>(initialAvailableLanguages);

	// Co-edited live, like the guide: every keystroke goes into the shared doc,
	// which the server saves. There is no Save. Viewers see it live and cannot
	// change it.
	const canEdit =
		page.data.user?.scope === 'admin' ||
		page.data.permissions?.role === 'editor' ||
		page.data.permissions?.role === 'admin';
	const session = acquireContentSession(
		projectId,
		'consent',
		presenceUser(page.data.user),
		// svelte-ignore state_referenced_locally
		initialErrors
	);
	onDestroy(() => session.release());
	const unbind = bindFlat({
		session,
		state: consent,
		texts: ['title', 'text'],
		defaults: { title: {}, text: {} },
		languages: () => availableLanguages.map((l) => l.code)
	});
	onDestroy(unbind);
	let editable = $derived(canEdit && session.loaded && session.status !== 'refused');
	let defaultLang = $derived(availableLanguages.find((l) => l.is_default)?.code ?? language);
	let languages = $derived([language, defaultLang]);

	// What respondents in `language` see: untranslated text is the default's.
	let title = $derived(pick(consent.title, languages));
	let text = $derived(pick(consent.text, languages));

	function readyToPublish(): boolean {
		return syncedForPublish(session);
	}

	// The consent from this page, the rest from the server.
	const parts: SetupParts = {
		guide: () => editingGuide(projectId, languages),
		consent: () => (title || text ? { title, text } : null),
		welcome: () => editingWelcome(projectId, languages)
	};

	let showExportPdfModal = $state(false);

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

	let languageName = $derived(
		availableLanguages.find((l) => l.code === language)?.name ?? language
	);
	let defaultLanguageName = $derived(
		availableLanguages.find((l) => l.code === defaultLang)?.name ?? defaultLang
	);
	let untranslated = $derived(
		[consent.title, consent.text].filter((t) => isUntranslated(t, language)).length
	);
	let translating = $state(false);

	async function translate() {
		translating = true;
		await translateMissing(projectId, language, languageName);
		translating = false;
	}

	// The consent's PDFs. Stored per language outside the versioned content,
	// so they reach respondents without a publish. A language without any
	// gets the default language's, as a set.
	let ownAttachments = $state<ConsentAttachmentPublic[]>([]);
	let defaultAttachments = $state<ConsentAttachmentPublic[]>([]);
	let attachmentsLoading = $state(true);
	// Set when a list could not be loaded, so an error never reads as "No PDFs".
	let attachmentsError = $state(false);
	let uploadingAttachments = $state(false);
	let deletingAttachment = $state<string | null>(null);
	let attachmentInput = $state<HTMLInputElement>();
	let usesDefaultAttachments = $derived(
		language !== defaultLang && ownAttachments.length === 0 && defaultAttachments.length > 0
	);
	let previewAttachments = $derived(
		usesDefaultAttachments
			? editorAttachmentLinks(projectId, defaultLang, defaultAttachments)
			: editorAttachmentLinks(projectId, language, ownAttachments)
	);

	async function listAttachments(lang: string): Promise<ConsentAttachmentPublic[]> {
		const res = await Projects.listConsentAttachments({
			path: { project_id: projectId, language: lang }
		});
		if (res.error) {
			attachmentsError = true;
			return [];
		}
		return res.data ?? [];
	}

	// The page is keyed on the language, so this runs once per language.
	onMount(async () => {
		const [own, fallback] = await Promise.all([
			listAttachments(language),
			language === defaultLang ? Promise.resolve([]) : listAttachments(defaultLang)
		]);
		ownAttachments = own;
		defaultAttachments = fallback;
		attachmentsLoading = false;
	});

	async function uploadAttachments(files: FileList) {
		if (!files.length) return;
		uploadingAttachments = true;
		const res = await Projects.uploadConsentAttachments({
			path: { project_id: projectId, language },
			body: { files: Array.from(files) }
		});
		uploadingAttachments = false;
		if (attachmentInput) attachmentInput.value = '';
		if (res.error) {
			toastApiError(res.error, 'Failed to upload the PDF');
			return;
		}
		ownAttachments = res.data ?? [];
		attachmentsError = false;
		toast.success(`Uploaded ${files.length} PDF${files.length === 1 ? '' : 's'}`);
	}

	async function deleteAttachment(filename: string) {
		deletingAttachment = filename;
		const res = await Projects.deleteConsentAttachment({
			path: { project_id: projectId, language, filename }
		});
		deletingAttachment = null;
		if (res.error) {
			toastApiError(res.error, 'Failed to remove the PDF');
			return;
		}
		ownAttachments = res.data ?? [];
		attachmentsError = false;
	}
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

<div class="flex min-h-full flex-col">
	<CollabPill {session} />
	<div class="mb-6">
		<h1 class="page-title">Consent</h1>
		<p class="mt-2 text-gray-600">
			Configure the consent message users must accept before starting the interview.
		</p>
	</div>

	<TranslationBanner
		{languageName}
		{defaultLanguageName}
		isDefault={language === defaultLang}
		{untranslated}
		inProgress={availableLanguages.find((l) => l.code === language)?.in_progress ?? false}
		{translating}
		disabled={!editable}
		onTranslate={translate}
	/>

	<div class="flex gap-8">
		<!-- Editor Panel -->
		<div class="min-w-0 flex-1">
			<div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
				<h3 class="mb-4 text-lg font-medium text-gray-900">
					<i class="fa-solid fa-pen-to-square mr-2 text-gray-400"></i>
					Edit Content
				</h3>

				<fieldset
					class="min-w-0 space-y-5"
					disabled={!editable}
					use:presence={{ session, isBlock: (id) => id.startsWith('consent-') }}
				>
					<div>
						<label for="consent-title" class="mb-1.5 block text-sm font-medium text-gray-700">
							Title
						</label>
						<input
							autocomplete="off"
							id="consent-title"
							lang={language}
							dir={textDir(language)}
							spellcheck="true"
							bind:value={consent.title[language]}
							placeholder={isolate(
								isUntranslated(consent.title, language) ? title : 'e.g., Consent to Participate'
							)}
							class={[
								'block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm placeholder:text-gray-400 focus:border-primary focus:ring-primary focus:outline-none',
								isUntranslated(consent.title, language) && 'border-amber-400 bg-amber-50'
							]}
						/>
					</div>

					<div>
						<label for="consent-text" class="mb-1.5 block text-sm font-medium text-gray-700">
							Message
						</label>
						<textarea
							autocomplete="off"
							id="consent-text"
							lang={language}
							dir={textDir(language)}
							spellcheck="true"
							bind:value={consent.text[language]}
							placeholder={isolate(
								isUntranslated(consent.text, language)
									? text
									: 'Write the consent information that participants must agree to before starting the interview...'
							)}
							rows="12"
							class={[
								'block w-full resize-y rounded-md border border-gray-300 px-3 py-2 shadow-sm placeholder:text-gray-400 focus:border-primary focus:ring-primary focus:outline-none',
								isUntranslated(consent.text, language) && 'border-amber-400 bg-amber-50'
							]}></textarea>
						<p class="mt-1.5 text-xs text-gray-500">
							Supports plain text with line breaks preserved.
						</p>
					</div>
				</fieldset>

				<!-- Attachments: files, not part of the co-edited doc -->
				<div class="mt-5">
					<div class="mb-1.5 flex items-center justify-between">
						<span class="text-sm font-medium text-gray-700">Attachments</span>
						{#if canEdit}
							<input
								bind:this={attachmentInput}
								type="file"
								accept=".pdf,application/pdf"
								multiple
								class="hidden"
								onchange={(e) => {
									const files = e.currentTarget.files;
									if (files) uploadAttachments(files);
								}}
								disabled={uploadingAttachments}
							/>
							<button
								type="button"
								class="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-50"
								onclick={() => attachmentInput?.click()}
								disabled={uploadingAttachments}
							>
								<i class="fa-solid fa-paperclip"></i>
								{uploadingAttachments ? 'Uploading...' : 'Add PDF'}
							</button>
						{/if}
					</div>
					{#if ownAttachments.length}
						<ul class="divide-y divide-gray-100 rounded-md border border-gray-200">
							{#each ownAttachments as attachment (attachment.filename)}
								<li class="flex items-center justify-between px-3 py-1.5">
									<!-- eslint-disable svelte/no-navigation-without-resolve -- a backend file, not a route -->
									<a
										href={editorAttachmentLink(projectId, language, attachment).href}
										target="_blank"
										rel="noopener noreferrer"
										class="flex min-w-0 items-center gap-2 text-sm text-gray-800 hover:underline"
									>
										<i class="fa-solid fa-file-pdf text-blue-800" aria-hidden="true"></i>
										<span class="truncate">{attachment.label}</span>
										<span class="shrink-0 text-xs text-gray-400">
											{formatBytes(attachment.size)}
										</span>
									</a>
									<!-- eslint-enable svelte/no-navigation-without-resolve -->
									{#if canEdit}
										<button
											type="button"
											class="ml-3 rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
											onclick={() => deleteAttachment(attachment.filename)}
											disabled={deletingAttachment === attachment.filename}
											title="Remove PDF"
											aria-label="Remove {attachment.label}"
										>
											<i class="fa-solid fa-trash text-xs"></i>
										</button>
									{/if}
								</li>
							{/each}
						</ul>
					{:else if attachmentsError}
						<p class="text-sm text-red-600">
							<i class="fa-solid fa-triangle-exclamation me-1" aria-hidden="true"></i>
							The PDFs could not be loaded. Reload the page to try again.
						</p>
					{:else if !attachmentsLoading}
						<p class="text-sm text-gray-500">
							{#if usesDefaultAttachments}
								No PDFs in {languageName}, so respondents get the {defaultLanguageName}
								ones. Add a PDF here to give {languageName} its own.
							{:else}
								No PDFs. Add PDFs, such as an information sheet, to show them as links under the
								consent message.
							{/if}
						</p>
					{/if}
					<p class="mt-1.5 text-xs text-gray-500">
						PDFs only, up to 10 MB each. The file name is the link's text. Changes reach respondents
						right away, without publishing.
					</p>
				</div>

				<!-- Actions -->
				<div class="mt-6 flex items-center gap-3 border-t border-gray-100 pt-5">
					<button
						type="button"
						onclick={() => (showFullscreenModal = true)}
						class="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-gray-300 transition-colors hover:bg-gray-50 focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:outline-none"
					>
						<i class="fa-solid fa-expand"></i>
						Fullscreen Preview
					</button>
				</div>
			</div>
		</div>

		<!-- Live Preview Panel -->
		<div id="preview" class="w-[420px] shrink-0">
			<div class="sticky top-below-banner">
				<div class="mb-3 flex items-center justify-between">
					<h3 class="text-sm font-medium text-gray-500">
						<i class="fa-solid fa-eye mr-1.5"></i>
						Live Preview
					</h3>
				</div>

				<!-- Modal Preview Container -->
				<div class="rounded-lg border border-gray-200 bg-gray-100 p-4 shadow-inner">
					<ConsentPreview {title} {text} attachments={previewAttachments} lang={language} />
				</div>

				<p class="mt-3 text-center text-xs text-gray-500">
					This is how participants will see the consent dialog.
				</p>
			</div>
		</div>
	</div>

	<!-- display:contents, not a plain wrapper: a sticky element cannot leave its
	     parent's box, so a wrapper with a box of its own would pin the bar to its
	     flow position instead of the foot of the scroll container. The spacer takes
	     the free space that the wrapper's mt-auto used to. -->
	<div class="contents">
		<div aria-hidden="true" class="mt-auto h-6"></div>
		<SetupActionBar
			{projectId}
			part="consent"
			errors={session.errors}
			lang={language}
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

<ExportPdfModal bind:open={showExportPdfModal} {exporting} onExport={handleExportPdf} />

<!-- Fullscreen Modal Preview -->
<ConsentModal
	show={showFullscreenModal}
	{title}
	{text}
	attachments={previewAttachments}
	lang={language}
	onAccept={() => (showFullscreenModal = false)}
	onDecline={() => (showFullscreenModal = false)}
	onClose={() => (showFullscreenModal = false)}
	isPreview={true}
/>
