import { Projects, Versions } from '$lib/api';
import type {
	ContentVersionSummaryPublic,
	InterviewStatus,
	InterviewType,
	LocalizedInterviewGuide,
	SampleRules,
	SurveyFacet,
	SurveyRule
} from '$lib/api/types.gen';
import { INTERVIEW_TYPE_LABELS } from '$lib/components/reports/flags';
import { formatDay } from '$lib/utils/datetime';

export const INTERVIEW_TYPES: InterviewType[] = ['distributed', 'manual_test', 'synthetic_test'];

export const INTERVIEW_STATUSES: InterviewStatus[] = ['completed', 'inactive', 'active'];

export const STATUS_LABELS: Record<InterviewStatus, string> = {
	completed: 'Completed',
	inactive: 'Inactive',
	active: 'Active'
};

export const TYPE_LABELS = INTERVIEW_TYPE_LABELS;

/** What a new sample starts as: the default's rules, everyone distributed. */
export function newRules(): SampleRules {
	return {
		interview_types: ['distributed'],
		statuses: null,
		languages: null,
		created_from: null,
		created_before: null,
		versions: null,
		deduplicate_by_pid: false,
		survey: []
	};
}

/**
 * A list rule as the API reads it: `null` for "any", never an empty list,
 * which would be a request for nothing.
 */
export function anyOrList<T>(values: T[]): T[] | null {
	return values.length > 0 ? values : null;
}

/** The day `days` after `day` (both `YYYY-MM-DD`), counted in calendar days. */
export function shiftDay(day: string, days: number): string {
	const date = new Date(`${day}T00:00:00Z`);
	date.setUTCDate(date.getUTCDate() + days);
	return date.toISOString().slice(0, 10);
}

/**
 * The last day a `created_before` rule takes in, as `YYYY-MM-DD`: the rule is
 * exclusive, so a range ending on a day is stored as the next day's start.
 */
export function lastDay(createdBefore: string): string {
	return shiftDay(createdBefore.slice(0, 10), -1);
}

/** `values` with `value` added or taken out. */
export function toggled<T>(values: readonly T[], value: T): T[] {
	return values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
}

function joinOr(words: string[]) {
	if (words.length <= 1) return words.join('');
	return `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}`;
}

/**
 * What the version rule and breakdown call the interviews that ran no guide
 * version: those from before versions were kept. The rule names them `null`.
 */
export const BEFORE_VERSIONS = 'Before versions';

/** One narrowing rule, as the page shows it: what it is about, and what it asks. */
export type RuleChip = {
	label: string;
	value: string;
	/** Names something the guide no longer has. */
	stale?: boolean;
};

/** How the page names the things rules refer to. */
export type RuleNames = {
	question: (questionId: string) => GuideQuestion | null;
	/** A guide version by its number: its published name where it has one. */
	version: (versionNo: number) => string;
	day: (iso: string) => string;
};

/**
 * How a page names what rules refer to: questions by the draft guide's index,
 * versions as the version breakdown names them, so a rule and the count it
 * produced agree.
 */
export function ruleNames(
	index: { byId: Map<string, GuideQuestion> },
	versions: readonly ContentVersionSummaryPublic[]
): RuleNames {
	return {
		question: (id) => index.byId.get(id) ?? null,
		version: (no) => {
			const version = versions.find((v) => v.version_no === no);
			return version?.semver ? `v${version.semver}` : `#${no}`;
		},
		day: (iso) => formatDay(iso)
	};
}

/**
 * The names `rules` need, fetched: the draft guide only if a rule names a
 * question, the published versions only if one names a version.
 */
export async function fetchRuleNames(
	projectId: string,
	rules: SampleRules,
	lang: string
): Promise<RuleNames> {
	const path = { project_id: projectId };
	const [guide, versions] = await Promise.all([
		rules.survey?.length ? Projects.getLocalizedGuide({ path }) : null,
		rules.versions?.some((no) => no !== null)
			? Versions.listContentVersions({ path, query: { kind: ['publish'], limit: 100 } })
			: null
	]);
	return ruleNames(guideIndex(guide?.data ?? null, lang), versions?.data?.items ?? []);
}

/** The rules that narrow, for reading a sample at a glance. */
export function ruleChips(rules: SampleRules, names: RuleNames): RuleChip[] {
	const chips: RuleChip[] = [];
	const types = rules.interview_types ?? ['distributed'];
	chips.push({ label: 'Type', value: joinOr(types.map((type) => TYPE_LABELS[type])) });
	if (rules.statuses?.length) {
		chips.push({
			label: 'Status',
			value: joinOr(rules.statuses.map((status) => STATUS_LABELS[status]))
		});
	}
	if (rules.languages?.length) {
		chips.push({
			label: 'Language',
			value: joinOr(rules.languages.map((code) => code.toUpperCase()))
		});
	}
	if (rules.created_from || rules.created_before) {
		const from = rules.created_from ? names.day(rules.created_from) : '…';
		const to = rules.created_before ? names.day(`${lastDay(rules.created_before)}T00:00:00`) : '…';
		chips.push({ label: 'Started', value: `${from} – ${to}` });
	}
	if (rules.versions?.length) {
		chips.push({
			label: 'Guide version',
			value: joinOr(rules.versions.map((no) => (no === null ? BEFORE_VERSIONS : names.version(no))))
		});
	}
	if (rules.deduplicate_by_pid) chips.push({ label: 'One per participant', value: '' });
	for (const rule of rules.survey ?? []) {
		const question = names.question(rule.question_id);
		const range = rule.low != null || rule.high != null;
		const options = (rule.option_ids ?? []).map((id) => question?.options.get(id));
		chips.push({
			label: question?.title ?? 'A question no longer in the guide',
			value: range
				? `${rule.low ?? '…'} – ${rule.high ?? '…'}`
				: joinOr([
						...options.map((label) => label ?? 'an option no longer offered'),
						...(rule.texts ?? []).map((text) => `“${text}”`)
					]),
			stale: !question || options.some((label) => label === undefined)
		});
	}
	return chips;
}

/** A question of the draft guide, by its place there. */
export type GuideQuestion = {
	id: string;
	title: string;
	/** Its options' ids, in order, for an item that has options. */
	optionIds: string[];
	/** What each option says, by id. */
	options: Map<string, string>;
};

/**
 * The guide's questions by place (`section,question`) and by id.
 *
 * The survey facets are positional -- they are Explore's, which reads the
 * current guide's places -- and the sample's rules name questions and options
 * by id, so the editor translates between them here, through the same draft
 * guide the backend reads the rules with.
 */
export function guideIndex(guide: LocalizedInterviewGuide | null, lang: string) {
	const byPlace = new Map<string, GuideQuestion>();
	const byId = new Map<string, GuideQuestion>();
	const textOf = (text: { [language: string]: string | undefined } | null | undefined) =>
		stripMarkup(text?.[lang] ?? Object.values(text ?? {})[0] ?? '');
	(guide?.question_sections ?? []).forEach((section, s) => {
		(section.questions ?? []).forEach((question, q) => {
			if (!question.id) return;
			const item = question.survey_item as
				{ options?: { id?: string; text?: Record<string, string> }[] } | null | undefined;
			const options = item?.options ?? [];
			const entry: GuideQuestion = {
				id: question.id,
				title: textOf(question.main_question),
				optionIds: options.map((option) => option.id ?? ''),
				options: new Map(options.map((option) => [option.id ?? '', textOf(option.text)]))
			};
			byPlace.set(`${s},${q}`, entry);
			byId.set(question.id, entry);
		});
	});
	return { byPlace, byId };
}

function stripMarkup(html: string) {
	return html
		.replace(/<[^>]*>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

/** The question a facet is about, or null for one the guide no longer has. */
export function facetQuestion(
	facet: SurveyFacet,
	byPlace: Map<string, GuideQuestion>
): GuideQuestion | null {
	return byPlace.get(`${facet.section},${facet.main_question}`) ?? null;
}

/** The rules with the one on `questionId` replaced, or dropped when empty. */
export function withSurveyRule(
	rules: SurveyRule[],
	questionId: string,
	next: Omit<SurveyRule, 'question_id'> | null
): SurveyRule[] {
	const rest = rules.filter((rule) => rule.question_id !== questionId);
	if (!next) return rest;
	const values = (next.option_ids?.length ?? 0) + (next.texts?.length ?? 0) > 0;
	const range = (next.low ?? '') !== '' || (next.high ?? '') !== '';
	if (!values && !range) return rest;
	return [...rest, { question_id: questionId, ...next }];
}

/** A rule's answer chosen or unchosen: an option by id, a write-in by text. */
export function toggleAnswer(
	rule: SurveyRule | undefined,
	answer: { optionId: string } | { text: string }
): Omit<SurveyRule, 'question_id'> {
	const optionIds = rule?.option_ids ?? [];
	const texts = rule?.texts ?? [];
	return 'optionId' in answer
		? { option_ids: toggled(optionIds, answer.optionId), texts }
		: { option_ids: optionIds, texts: toggled(texts, answer.text) };
}
