import { getContext, setContext } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';

import type { AnswerInputEventKind } from '$lib/api';

/**
 * How a live interview treats text that does not come from the respondent's
 * keyboard, for every field they answer in: the message box and the survey's
 * text fields.
 *
 * A project can block pasting (`InterviewConfig.block_paste`). Then a paste
 * or drop into an answer is refused, the respondent is told why, and the
 * browser is asked not to suggest earlier entries. Either way it is recorded,
 * as a paste or as a refused one, with the length of the text and never the
 * text, for the researcher to see on the transcript. (Copying from the conversation and
 * leaving the page are recorded in every interview; see `InterviewChat`.)
 *
 * Provided by `InterviewChat`. The same survey fields also render read-only
 * on transcripts and in the guide editor's preview, which provide none, so
 * there `answerField` does nothing.
 */
export interface AnswerInput {
	readonly blockPaste: boolean;
	/** A paste or drop was refused. */
	onBlocked(): void;
	/** Something to record while pasting is allowed. */
	record(kind: AnswerInputEventKind, measure: { length?: number; duration_ms?: number }): void;
}

const KEY = Symbol('answer-input');

export function setAnswerInput(input: AnswerInput): void {
	setContext(KEY, input);
}

/** The live interview's, or undefined anywhere else. */
export function getAnswerInput(): AnswerInput | undefined {
	return getContext<AnswerInput | undefined>(KEY);
}

/**
 * Attach to a field the respondent answers in. Blocks pasting and dropping
 * text into it, or records them, as the interview says.
 */
export function answerField(
	input: AnswerInput | undefined
): Attachment<HTMLInputElement | HTMLTextAreaElement> {
	return (field) => {
		if (!input) return;
		const answer = input;

		function intercept(kind: 'paste' | 'drop', text: string, event: Event) {
			if (!text) return;
			if (answer.blockPaste) {
				event.preventDefault();
				answer.onBlocked();
				answer.record(`blocked_${kind}`, { length: text.length });
			} else {
				answer.record(kind, { length: text.length });
			}
		}

		const offPaste = on(field, 'paste', (event) =>
			intercept('paste', event.clipboardData?.getData('text') ?? '', event)
		);
		const offDrop = on(field, 'drop', (event) =>
			intercept('drop', event.dataTransfer?.getData('text') ?? '', event)
		);

		// Earlier entries offered by the browser are text from elsewhere too.
		const autocomplete = field.getAttribute('autocomplete');
		if (answer.blockPaste) field.setAttribute('autocomplete', 'off');

		return () => {
			offPaste();
			offDrop();
			if (autocomplete === null) field.removeAttribute('autocomplete');
			else field.setAttribute('autocomplete', autocomplete);
		};
	};
}
