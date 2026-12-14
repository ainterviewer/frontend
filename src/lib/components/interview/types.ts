import type { AnswerInputEventPublic, MessagePublic, MessageReportPublic } from '$lib/api';

import type { SecurityEvent } from './security';

/** Websocket close code the backend uses when the `interview_token` cookie is
 *  missing or no longer decodes. The handshake is accepted first precisely so
 *  this code can reach us: a rejected handshake arrives as an opaque error with
 *  no status, which is indistinguishable from the server being unreachable.
 *  Keep in sync with `WS_UNAUTHORIZED` in `app/api/websockets/auth.py`. */
export const WS_UNAUTHORIZED = 4401;
export type SurveyItemUnion = NonNullable<MessagePublic['survey_item']>;
export type MessageType = 'sent' | 'received' | 'system';

export interface Message {
	id?: string | number;
	text?: string;
	type: MessageType;
	message_id?: number | string;
	skipped_by_condition?: boolean;
	/** A message from the security check, drawn as an event rather than a
	 *  bubble; see `./security`. Always on a `system` message. */
	security?: SecurityEvent;
	/**
	 * The guide rule this question is subject to, as one line of prose — see
	 * `$lib/analysis/conditions`. Resolved by whoever builds the message, since
	 * the guide is one object and the messages are many.
	 */
	condition?: string | null;
	feedback?: 'positive' | 'negative' | null;
	/**
	 * The respondent's reports of this question, oldest first. Only ever
	 * populated on the transcript: during the interview a report is the
	 * dialog's business and is not drawn into the conversation.
	 */
	reports?: MessageReportPublic[];
	/**
	 * What the respondent did besides typing while answering: pasting,
	 * copying, leaving the page. Only on the transcript, where it is moved
	 * from the question it is stored on to the answer given to it.
	 */
	input_events?: AnswerInputEventPublic[];
	survey_item?: SurveyItemUnion | null;
	/** A survey message whose answer has been submitted. Set live by the chat
	 *  client; the transcript builds already-answered messages without it. */
	answered?: boolean;
	/** A survey message the respondent skipped rather than answered. Set live
	 *  by the chat client, so the item stops taking input. */
	skipped?: boolean;
	/** A question whose answer is the survey item pushed a beat after it. The
	 *  two are one turn, and in that beat the list ends on what looks like an
	 *  ordinary typed-answer question — see `surveyActive` in `InterviewChat`. */
	survey_prompt?: boolean;
	image?: { src: string; alt?: string; primer?: string };
	audio?: { blob: Blob; duration: number };
	/** Server-side recording a transcribed voice message came from. */
	audio_file?: string | null;
	can_answer?: boolean;
	/** The guide's `can_skip` for the question this asks. Absent means yes. */
	can_skip?: boolean;
	user_image?: boolean;
	question_label?: string;
	section?: number | null;
	/** When the message was sent. Only a stored transcript has it. */
	created_at?: string | null;
	// For survey responses or other internal use
	options?: unknown;
	required?: boolean;
	answer?: string;
}
