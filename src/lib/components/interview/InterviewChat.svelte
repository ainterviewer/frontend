<script lang="ts">
	import { onMount, tick } from 'svelte';

	import { Auth, type InterviewConfig, type InterviewType, type ReportReason } from '$lib/api';
	import InterviewMessage from '$lib/components/interview/InterviewMessage.svelte';
	import { answerField, type AnswerInput, setAnswerInput } from '$lib/interview/answerInput';
	import { type ChatClient } from '$lib/interview/chat.svelte';
	import { getReportText, getUiText } from '$lib/respondentText';

	import GradientProgressBar from './GradientProgressBar.svelte';
	import Modal from './Modal.svelte';
	import ReportDialog from './ReportDialog.svelte';
	import SecurityInterventionModal from './SecurityInterventionModal.svelte';
	import SpeechInput from './SpeechInput.svelte';
	import TimedMessageModal from './TimedMessageModal.svelte';
	import { TtsPlayer } from './tts';
	import TypingIndicator from './TypingIndicator.svelte';
	import WaitingNotice from './WaitingNotice.svelte';

	interface Props {
		chat: ChatClient;
		lang: string;
		interviewType?: InterviewType;
		interviewConfig: InterviewConfig;
		helpTitle: string;
		helpText: string;
		exitTitle: string;
		exitText: string;
		exitButtonText: string;
	}

	let {
		chat,
		lang,
		interviewType,
		interviewConfig,
		helpTitle,
		helpText,
		exitTitle,
		exitText,
		exitButtonText
	}: Props = $props();

	let scroller: HTMLDivElement | undefined = $state();
	let messagesContainer: HTMLDivElement | undefined = $state();
	let textarea: HTMLTextAreaElement | undefined = $state();
	let fileInput: HTMLInputElement | undefined = $state();

	let showHelp = $state(false);
	let showExit = $state(false);
	let isRecording = $state(false);

	// The question the report dialog is open for, or null. One dialog for the
	// whole transcript rather than one per bubble: it is a full-screen modal,
	// and mounting one per message would put dozens of them on the page.
	let reportingMessageId = $state<string | number | null>(null);
	const reportText = $derived(getReportText(lang));
	const chatText = $derived(getUiText(lang).chat);
	const connectionText = $derived(getUiText(lang).connection);

	/**
	 * The index of the message that offers "Skip", or -1 for none.
	 *
	 * The skip control message applies to whatever question the interview is
	 * waiting on, so it is only offered on that question -- when it is something
	 * the respondent was actually asked (`can_answer`; a section intro takes no
	 * answer and the next message arrives on its own), and when the guide lets
	 * it be skipped (`can_skip`). Usually that is the last message. A survey's
	 * options arrive as a message of their own after the question, so for one
	 * still waiting on an answer it is the question bubble before them.
	 */
	let skippableIndex = $derived.by(() => {
		const i = chat.messages.length - 1;
		const last = chat.messages[i];
		if (!last || last.can_skip === false) return -1;
		if (last.survey_item) {
			const prompt = chat.messages[i - 1];
			const isPrompt =
				prompt?.survey_prompt && String(prompt.message_id) === String(last.message_id);
			return !last.answered && isPrompt ? i - 1 : -1;
		}
		return last.type === 'received' && last.can_answer !== false ? i : -1;
	});

	// The dialog offers to skip only the question the Skip button is on, or it
	// would offer to skip one question and skip another.
	let reportedQuestionSkippable = $derived(
		reportingMessageId !== null &&
			skippableIndex >= 0 &&
			chat.messages[skippableIndex].message_id === reportingMessageId
	);

	let imageUpload = $state(false);

	/*
	 * Text that does not come from the respondent's keyboard: blocked where the
	 * project blocks pasting, recorded where it does not (see
	 * `$lib/interview/answerInput`). The survey's text fields take the same
	 * rules from context. Copies out of the conversation and leaving the page
	 * are recorded either way.
	 */
	const blockPaste = $derived(interviewConfig.block_paste ?? false);
	let pasteBlockedShown = $state(false);
	let pasteBlockedTimer: ReturnType<typeof setTimeout> | undefined;

	const answerInput: AnswerInput = {
		get blockPaste() {
			return blockPaste;
		},
		onBlocked() {
			pasteBlockedShown = true;
			clearTimeout(pasteBlockedTimer);
			pasteBlockedTimer = setTimeout(() => (pasteBlockedShown = false), 4000);
		},
		record(kind, measure) {
			chat.recordInputEvent(kind, measure);
		}
	};
	setAnswerInput(answerInput);

	/** Text copied out of the conversation, such as a question to look up. */
	function onTranscriptCopy() {
		const length = document.getSelection()?.toString().length ?? 0;
		if (length) answerInput.record('copy', { length });
	}

	// Leaving the page for another tab or app, and for how long. Recorded on
	// coming back, so a respondent who never returns leaves no event; under a
	// second is a notification glanced at, not worth a line.
	let hiddenAt: number | null = null;
	function onVisibilityChange() {
		if (document.visibilityState === 'hidden') {
			hiddenAt = performance.now();
		} else if (hiddenAt !== null) {
			const duration_ms = Math.round(performance.now() - hiddenAt);
			hiddenAt = null;
			if (duration_ms >= 1000) answerInput.record('left_page', { duration_ms });
		}
	}
	onMount(() => () => clearTimeout(pasteBlockedTimer));

	// Detected after mount to avoid a hydration mismatch on the shortcut hint
	let isMac = $state(false);
	onMount(() => {
		isMac = /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);
	});

	/*
	 * Two different questions get asked about surveys here, and they are not the
	 * same question.
	 *
	 * `surveyActive` sizes the message box: survey items are answered by
	 * clicking, so the box collapses out of the way for as long as the interview
	 * is in a run of them. It is scanned backwards rather than read off the last
	 * message because a run has to read as one continuous state -- expanding and
	 * re-collapsing the box in the beat between one item being answered and the
	 * next arriving both flickers and, since the box grows upward into the
	 * transcript, shoves the typing indicator out of view.
	 */
	let surveyActive = $derived.by(() => {
		for (let i = chat.messages.length - 1; i >= 0; i--) {
			const m = chat.messages[i];
			if (m.survey_item || m.survey_prompt) return true;
			// The same test the socket uses to decide whether to enable the
			// input, so the box's size and whether it can be typed in agree.
			if (m.type === 'received' && m.can_answer !== false) return false;
		}
		return false;
	});

	/*
	 * `surveyUnanswered` anchors the view. Only a survey still waiting on an
	 * answer holds the scroll on the question above it; once answered it is
	 * history like any other message, and the view follows the bottom again so
	 * the reply it triggers is not left below the fold.
	 */
	let surveyUnanswered = $derived.by(() => {
		const last = chat.messages[chat.messages.length - 1];
		return !!last?.survey_item && !last.answered;
	});

	/*
	 * Auto-scroll.
	 *
	 * Scrolling once, when the message list changes, is not enough: the message
	 * keeps growing after that first frame -- an image decodes, a survey's
	 * options lay out, a webfont swaps, the textarea resizes -- and a smooth
	 * scroll aimed at the old height lands short, leaving the new message half
	 * off-screen. So a state change sets an intent (follow the bottom, or hold a
	 * survey's question at the top), and a ResizeObserver re-applies it on every
	 * relayout until the respondent scrolls somewhere themselves.
	 */

	/** Element to keep at the top of the view; null means follow the bottom. */
	let followTarget: Element | null = null;
	let following = false;

	$effect(() => {
		const _ = [
			chat.messages.length,
			chat.showTypingIndicator,
			chat.waitingNotice,
			surveyUnanswered,
			!!chat.redirect
		];
		startFollowing();
	});

	async function startFollowing() {
		await tick();
		if (!scroller || !messagesContainer) return;
		followTarget = surveyUnanswered ? surveyQuestionElement() : null;
		following = true;
		applyScroll('smooth');
	}

	/**
	 * The question a survey belongs to, so question and options are on screen
	 * together -- the options alone say nothing about what is being asked.
	 */
	function surveyQuestionElement(): Element | null {
		if (!messagesContainer) return null;
		let surveyIdx = -1;
		for (let i = chat.messages.length - 1; i >= 0; i--) {
			if (chat.messages[i].survey_item) {
				surveyIdx = i;
				break;
			}
		}
		for (let i = surveyIdx - 1; i >= 0; i--) {
			if (chat.messages[i].type === 'received') return messagesContainer.children[i] ?? null;
		}
		return null;
	}

	function applyScroll(behavior: ScrollBehavior) {
		if (!scroller) return;
		// The browser clamps past the end, so a short survey still ends up fully
		// visible rather than scrolled to a position that does not exist.
		const top = followTarget
			? scroller.scrollTop +
				(followTarget.getBoundingClientRect().top - scroller.getBoundingClientRect().top)
			: scroller.scrollHeight;
		scroller.scrollTo({ top, behavior });
	}

	$effect(() => {
		if (!scroller || !messagesContainer) return;
		// Re-aiming a smooth scroll retargets the animation already running
		// rather than starting a competing one, so following a growing message
		// stays one continuous movement.
		const observer = new ResizeObserver(() => {
			if (following) applyScroll('smooth');
		});
		// Both boxes: the transcript grows as a message finishes rendering, and
		// the viewport itself shrinks when the message box below it expands.
		// Either one leaves what we scrolled to half off-screen.
		observer.observe(messagesContainer);
		observer.observe(scroller);

		// Only a deliberate scroll stops the follow -- programmatic smooth
		// scrolling emits `scroll` events of its own, so that event cannot tell
		// us apart from the respondent. Bound here rather than in the markup so
		// they can be passive, and so the scroll container stays a plain
		// non-interactive element.
		const release = () => {
			following = false;
		};
		const el = scroller;
		el.addEventListener('wheel', release, { passive: true });
		el.addEventListener('touchmove', release, { passive: true });

		return () => {
			observer.disconnect();
			el.removeEventListener('wheel', release);
			el.removeEventListener('touchmove', release);
		};
	});

	function handleInput(e: Event) {
		const target = e.target as HTMLTextAreaElement;
		target.style.height = 'auto';
		target.style.height = target.scrollHeight + 'px';
		if (target.scrollHeight > 150) {
			target.style.overflowY = 'scroll';
		} else {
			target.style.overflowY = 'hidden';
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
			handleSubmit(e);
		}
	}

	function handleSubmit(e: Event) {
		e.preventDefault();
		if (!chat.draft.trim()) return;
		// Not sent while reconnecting: keep the text for the respondent to send.
		if (!chat.sendMessage(chat.draft.trim())) return;
		chat.draft = '';
		if (textarea) {
			textarea.style.height = 'auto';
		}
	}

	function triggerCamera() {
		fileInput?.click();
	}

	function handleFileSelect(e: Event) {
		const target = e.target as HTMLInputElement;
		if (target.files && target.files.length > 0) {
			chat.sendImage(target.files[0]);
			target.value = '';
		}
	}

	async function exitInterview() {
		const { error } = await Auth.exit();
		if (error) {
			console.error('Failed to exit interview:', error);
			return;
		}

		if (interviewType === 'manual_test' && window.opener) {
			window.close();
		} else {
			window.location.href = '/';
		}
	}

	// Auto-play: when enabled, each new interviewer message is read aloud,
	// queued one at a time in arrival order.
	let autoPlayAudio = $state(false);
	const tts = new TtsPlayer();
	// Messages up to this index have already been considered for speech.
	let spokenUpTo = 0;

	function speakableMessage(msg: (typeof chat.messages)[number] | undefined) {
		return (
			msg &&
			msg.type === 'received' &&
			msg.message_id != null &&
			msg.text &&
			!msg.text.startsWith('<|')
		);
	}

	function toggleAutoPlay() {
		autoPlayAudio = !autoPlayAudio;
		if (!autoPlayAudio) {
			tts.stop();
			return;
		}
		// Only speak messages arriving from here on, plus the current question.
		// Reading it right away also runs inside the click gesture, which
		// unlocks audio playback under browser autoplay policies.
		spokenUpTo = chat.messages.length;
		for (let i = chat.messages.length - 1; i >= 0; i--) {
			const msg = chat.messages[i];
			if (speakableMessage(msg)) {
				tts.enqueue(Number(msg.message_id));
				return;
			}
		}
	}

	$effect(() => {
		const count = chat.messages.length;
		if (!autoPlayAudio) return;
		for (let i = spokenUpTo; i < count; i++) {
			const msg = chat.messages[i];
			if (speakableMessage(msg)) tts.enqueue(Number(msg.message_id));
		}
		spokenUpTo = count;
	});

	// Stop playback when the chat unmounts.
	$effect(() => () => tts.stop());

	function handleTranscript(transcript: string, audioFilename: string | null) {
		isRecording = false;
		const text = transcript.trim();
		if (text) {
			// The connection dropped while recording: put the words in the field
			// to send once it is back, rather than lose them.
			if (!chat.sendMessage(text, audioFilename)) chat.draft = text;
		} else {
			// The recording is persisted server-side, but no transcript came back.
			chat.messages.push({
				type: 'system',
				text: 'Your recording could not be transcribed. Please try again or type your answer.'
			});
		}
	}
</script>

<!--
	A test interview -- a collaborator trying the draft, or someone they shared
	a test link with -- says so, so nobody takes it for the study itself.
-->
{#if interviewType && interviewType !== 'distributed'}
	<p
		role="note"
		class="mx-auto mt-1 mb-2 flex w-fit max-w-[90%] items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-center text-xs font-medium text-amber-800 ring-1 ring-amber-200 lg:mt-4"
	>
		<i class="fa-solid fa-flask" aria-hidden="true"></i>
		{chatText.test_banner}
	</p>
{/if}

<!-- Chat Area -->
<!--
	One scroll container, not two: with `overflow-y-auto` on both this element
	and the message list inside it, a scroll had to be split across two nested
	scrollers, and neither ended up where it was aimed.
-->
<div
	bind:this={scroller}
	class="mb-1 flex flex-1 grow flex-col items-center overflow-y-auto lg:mb-4"
>
	<div
		id="messages"
		bind:this={messagesContainer}
		oncopy={onTranscriptCopy}
		class="w-full flex-1 px-2.5 pt-1 sm:w-[90%] sm:max-w-175 sm:min-w-125 sm:px-0 lg:pt-4"
	>
		{#each chat.messages as msg, i (i)}
			<div
				class={msg.type === 'system' ? 'mb-4 text-center text-sm text-gray-500 select-none' : ''}
			>
				{#if msg.type === 'system'}
					{msg.text}
				{:else}
					<InterviewMessage
						message={msg}
						{lang}
						skippable={i === skippableIndex}
						onFeedback={(f: 'positive' | 'negative' | null, id: string | number) =>
							chat.sendFeedback(f, id)}
						onSkip={() => chat.sendSkip()}
						onReport={(id: string | number) => (reportingMessageId = id)}
						reportLabel={reportText.trigger_label}
						onSurveyAnswer={(ans: unknown, id: string | number) => chat.sendSurveyResponse(ans, id)}
					/>
				{/if}
			</div>
		{/each}

		{#if chat.showTypingIndicator}
			<TypingIndicator />
		{:else if chat.waitingNotice}
			<WaitingNotice text={chat.waitingNotice} />
		{/if}

		<!--
			The project sends respondents on when the interview ends, e.g. back to
			the survey panel they came from. Under the end of the conversation, so
			the outro stays readable above it and nothing covers the page; the
			button is for whoever has read it and does not want to wait.
		-->
		{#if chat.redirect}
			<div
				class="mb-4 flex flex-col items-center gap-2 text-center text-sm text-gray-500"
				role="status"
				aria-live="polite"
			>
				<span>{connectionText.redirecting(chat.redirect.remaining)}</span>
				<!-- A button, not a link: leaving goes through `location.replace`, so
				     the back button does not return into the finished interview. -->
				<button
					type="button"
					class="rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-gray-700 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
					onclick={() => chat.continueRedirect()}
				>
					{connectionText.continue_now}
				</button>
			</div>
		{/if}
	</div>
</div>

<!-- Reconnection Indicator -->
{#if !chat.reconnectFailed && chat.isReconnecting && chat.messages.length > 0}
	<div
		class="fixed top-2 right-1/2 z-50 flex translate-x-[50%] items-center rounded-full bg-gray-900/90 px-4 py-2 text-sm font-medium text-white shadow-xl backdrop-blur-md transition-all lg:right-4 lg:translate-x-0 lg:rtl:right-auto lg:rtl:left-4"
	>
		<div
			class="me-2 h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white"
		></div>
		{connectionText.reconnecting}
	</div>
{/if}

<!-- Service Unavailable -->
<!--
	The interview cannot run — the server reported a failure, or it kept
	accepting connections and dying on them. Deliberately offers no Retry: we
	already know retrying reproduces it, and a button that never works is worse
	than none. The respondent's answers are saved, so say that much and point
	them at the person who sent the link.
-->
{#if chat.serviceUnavailable}
	<div
		class="fixed inset-0 z-100 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
		role="alertdialog"
		aria-modal="true"
		aria-labelledby="service-unavailable-title"
	>
		<div
			class="relative z-10 w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl ring-1 ring-black/5"
		>
			<div class="flex gap-4">
				<div
					class="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100"
				>
					<i class="fa-solid fa-triangle-exclamation text-red-600"></i>
				</div>
				<div>
					<h2 id="service-unavailable-title" class="text-lg font-semibold text-gray-900">
						{connectionText.unavailable_title}
					</h2>
					<p class="mt-2 text-sm text-gray-600">
						{connectionText.unavailable_text}
					</p>
				</div>
			</div>
		</div>
	</div>
{/if}

<!-- Reconnection Failure -->
{#if chat.reconnectFailed}
	<div
		class="fixed top-2 right-1/2 z-50 flex translate-x-[50%] items-center gap-3 rounded-lg bg-red-600/95 px-4 py-2 text-sm font-medium text-white shadow-xl backdrop-blur-md lg:right-4 lg:translate-x-0 lg:rtl:right-auto lg:rtl:left-4"
	>
		<span>{connectionText.lost}</span>
		<button
			type="button"
			class="rounded bg-white/15 px-2 py-1 text-xs font-semibold transition-colors hover:bg-white/25"
			onclick={() => chat.manualReconnect()}
		>
			{connectionText.retry}
		</button>
	</div>
{/if}

<!-- Expired Session -->
<!--
	Deliberately not a Modal: Modal is dismissable, and there is nothing behind
	this to go back to. The interview cannot be resumed from this browser, so
	starting over is the only move — say so rather than reloading out from under
	the respondent with no explanation.
-->
{#if chat.sessionExpired}
	<div
		class="fixed inset-0 z-100 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
		role="alertdialog"
		aria-modal="true"
		aria-labelledby="session-expired-title"
	>
		<div
			class="relative z-10 w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl ring-1 ring-black/5"
		>
			<h2 id="session-expired-title" class="text-lg font-semibold text-gray-900">
				{connectionText.expired_title}
			</h2>
			<p class="mt-3 text-sm text-gray-600">
				{connectionText.expired_text}
			</p>
			<div class="mt-6 flex justify-end">
				<button
					type="button"
					class="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-gray-700 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
					onclick={() => chat.startOver()}
				>
					{connectionText.start_over}
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Security Intervention -->
{#if chat.securityIntervention}
	<SecurityInterventionModal
		intervention={chat.securityIntervention}
		{lang}
		onRespond={(choice) => chat.respondToIntervention(choice)}
		onDismiss={() => chat.dismissIntervention()}
	/>
{:else if chat.timedNotices.length}
	<TimedMessageModal text={chat.timedNotices[0]} {lang} onClose={() => chat.timedNotices.shift()} />
{/if}

<svelte:document onvisibilitychange={onVisibilityChange} />

<!-- Input Area -->
<div class="flex w-full flex-col items-center pb-2">
	<!-- Always rendered, so screen readers announce the notice when it fills;
	     empty, it takes no room. -->
	<p role="status" class="px-4 text-center text-xs text-gray-600 sm:px-0">
		{#if pasteBlockedShown}
			<span class="mb-1 block">
				<i class="fa-solid fa-ban me-1" aria-hidden="true"></i>{chatText.paste_blocked}
			</span>
		{/if}
	</p>
	<form
		onsubmit={handleSubmit}
		class="flex w-full flex-row items-center justify-center px-4 sm:px-0"
	>
		<!-- Controls, at the start -->
		<div class="me-2 flex flex-col gap-1.75">
			{#if imageUpload}
				<button
					type="button"
					class="flex h-7.5 w-7.5 items-center justify-center bg-center bg-no-repeat p-0 transition-colors hover:bg-gray-100 disabled:opacity-50"
					onclick={triggerCamera}
					disabled={!chat.canSend}
					title={chatText.upload_image}
				>
					<i class="fa-regular fa-image text-lg text-gray-600"></i>
				</button>
				<input
					bind:this={fileInput}
					type="file"
					accept="image/*"
					capture={imageUpload === 'camera' ? 'environment' : undefined}
					class="hidden"
					onchange={handleFileSelect}
				/>
			{/if}
			<button
				type="button"
				class="flex size-8 items-center justify-center rounded-md bg-center bg-no-repeat p-0 transition-colors hover:bg-gray-200"
				class:hidden={!interviewConfig.with_audio}
				onclick={toggleAutoPlay}
				title={autoPlayAudio ? chatText.stop_reading_aloud : chatText.read_aloud}
			>
				{#if autoPlayAudio}
					<i class="fa-solid fa-volume-high text-lg text-primary"></i>
				{:else}
					<i class="fa-solid fa-volume-xmark text-lg text-gray-600"></i>
				{/if}
			</button>
			<button
				type="button"
				class="flex size-8 items-center justify-center rounded-md bg-center bg-no-repeat p-0 transition-colors hover:bg-gray-200"
				onclick={() => (showHelp = true)}
				title={chatText.show_help}
			>
				<i class="fa-regular fa-circle-question text-lg text-gray-600"></i>
			</button>
			<button
				type="button"
				class="flex size-8 items-center justify-center rounded-md bg-center bg-no-repeat p-0 transition-colors hover:bg-gray-200"
				onclick={() => (showExit = true)}
				title={chatText.end_interview}
			>
				<i class="fa-solid fa-door-open text-lg text-gray-600"></i>
			</button>
		</div>

		<!-- Textarea / speech indicator while recording -->
		<!-- A reply takes the direction of its own words once it has some; empty,
		     the field follows the page, so it starts on the right in Arabic.
		     (`dir="auto"` with no letters to go by falls back to left to right.) -->
		{#if isRecording}
			<SpeechInput {lang} onTranscript={handleTranscript} onCancel={() => (isRecording = false)} />
		{:else}
			<textarea
				bind:this={textarea}
				bind:value={chat.draft}
				disabled={!chat.inputEnabled}
				rows="1"
				placeholder="Aa"
				{lang}
				dir={chat.draft ? 'auto' : undefined}
				class="
					w-full resize-none rounded border border-gray-300 p-2.5 shadow-sm transition-all
					focus:border-primary focus:ring-1 focus:ring-primary/50 focus:outline-none
					disabled:text-[#666666]
					sm:max-h-32 sm:w-[40%] sm:max-w-125 sm:min-w-85
				"
				class:min-h-25={!surveyActive}
				class:min-h-10={surveyActive}
				oninput={handleInput}
				onkeydown={handleKeydown}
				{@attach answerField(answerInput)}></textarea>
		{/if}

		<!-- Send Button -->
		<div class="ms-1.5 flex flex-col">
			<button
				type="submit"
				disabled={!chat.canSend || !chat.draft.trim()}
				id="send-message"
				class="
					mt-3.75 cursor-pointer rounded bg-primary px-3 py-1.5 text-sm text-white transition-colors
					hover:bg-dark
					disabled:cursor-not-allowed disabled:bg-[#cccccc] disabled:text-[#666666]
				"
				title={chatText.send_title(isMac ? '⌘+Enter' : 'Ctrl+Enter')}
			>
				{chatText.send}
			</button>
			<!-- Left to right in any language: a key combination, not words. -->
			<div dir="ltr" class="mt-1 hidden text-center text-xs text-gray-400 sm:block">
				<span class="font-sans">{isMac ? '⌘' : 'ctrl'}</span>+<span class="font-bold">↵</span>
			</div>
			<div class="flex" class:hidden={!interviewConfig.with_audio}>
				<button
					type="button"
					class="
          m-auto flex size-8 items-center justify-center rounded-md bg-center
          bg-no-repeat p-0 text-gray-600 transition-colors hover:bg-gray-200
					disabled:cursor-not-allowed disabled:text-gray-400 disabled:hover:bg-white
          "
					onclick={() => (isRecording = true)}
					disabled={!chat.canSend || isRecording}
					title={chatText.record_audio}
				>
					<i class="fas fa-microphone-lines text-lg"></i>
				</button>
			</div>
		</div>
	</form>

	<div class="mt-2 w-full max-w-100 px-4 sm:px-0">
		<GradientProgressBar progress={chat.progress} />
	</div>
</div>

<ReportDialog
	show={reportingMessageId !== null}
	text={reportText}
	canSkip={reportedQuestionSkippable}
	onSubmit={(reason: ReportReason, comment: string | null) =>
		reportingMessageId === null
			? Promise.resolve(false)
			: chat.sendReport(reportingMessageId, reason, comment)}
	onSkip={() => chat.sendSkip()}
	onClose={() => (reportingMessageId = null)}
/>

<Modal show={showHelp} title={helpTitle} onClose={() => (showHelp = false)}>
	<div class="modal-prose prose prose-sm max-w-none text-gray-800">
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html helpText}
	</div>
</Modal>

<Modal show={showExit} title={exitTitle} onClose={() => (showExit = false)}>
	<div class="modal-prose prose prose-sm max-w-none text-gray-800">
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html exitText}
	</div>
	<div class="mt-6 flex justify-end">
		<button
			class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
			onclick={exitInterview}
		>
			{exitButtonText}
		</button>
	</div>
</Modal>

<style>
	/* Tailwind Typography wraps inline <code> in literal backticks — drop them. */
	.modal-prose :global(code::before),
	.modal-prose :global(code::after) {
		content: none;
	}

	/* Render the model name(s) as a wrapped row of pills rather than a bullet list. */
	.modal-prose :global(ul.model-list) {
		list-style: none;
		margin: 0.75rem 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.modal-prose :global(ul.model-list li) {
		margin: 0;
		padding: 0;
	}

	.modal-prose :global(ul.model-list code) {
		display: inline-block;
		border: 1px solid var(--color-gray-200, #e5e7eb);
		border-radius: 0.5rem;
		background-color: var(--color-gray-50, #f9fafb);
		padding: 0.25rem 0.625rem;
		font-size: 0.8125rem;
		font-weight: 500;
		color: var(--color-gray-700, #374151);
	}
</style>
