import type { LocalizedConditionEvaluation, LocalizedOption } from '$lib/api/types.gen';

import { normalizeMatch } from './casefold';
import { conditionOptions } from './conditions';
import type { GuideQuestion, LocalCondition, LocalConditionBlock } from './types';

// Questions are alternatives when their conditions never let a respondent be
// asked more than one: each skips on an answer to the same earlier question,
// and every possible answer leaves at most one question unskipped. Only conditions
// that can be proven so are recognized -- match checks on one question's main
// answer, whose possible answers can be enumerated. A classification can come out
// either way, and an open answer need not be a number at all ("seventeen"), which
// fails every order comparison, so neither ever counts.
//
// Like the library, the proof assumes the read question was answered. An
// unanswered one leaves both conditions unknown, and neither fires. Nor does it
// count an answer typed into "Other", which matches no option: when that asks a
// respondent both, the pair is still alternatives, with `other` set.

export type Alternatives = {
	// The question all conditions read.
	sourceId: string;
	// The condition skipping each question, by that question's id.
	rules: Record<string, LocalCondition>;
	// Every respondent who answers is asked exactly one alternative; false when an
	// answer skips every alternative.
	exhaustive: boolean;
	// Some answer typed into "Other" leaves multiple alternatives unskipped.
	other: boolean;
};

// `ticked` marks a multiple-choice answer: the options it holds were all ticked.
// `other` marks one typed into "Other".
type Answer = {
	text: string;
	options: string[];
	rank?: number;
	ticked?: boolean;
	other?: boolean;
};
type Operator = NonNullable<LocalizedConditionEvaluation['comparison_operator']>;

const MAX_CHECKBOX_OPTIONS = 8;
// Stands for "Other" among the options an answer holds: no condition names it.
const OTHER = '\u0000other';

function compare(operator: Operator, left: number, right: number) {
	switch (operator) {
		case '==':
			return left === right;
		case '<':
			return left < right;
		case '<=':
			return left <= right;
		case '>':
			return left > right;
		case '>=':
			return left >= right;
	}
}

// What the library's `float()` accepts, near enough: a number, or a numeric string.
function toNumber(value: unknown): number | undefined {
	if (typeof value === 'number') return value;
	if (typeof value !== 'string' || !value.trim()) return undefined;
	const number = Number(value);
	return Number.isFinite(number) ? number : undefined;
}

// Mirrors the library's `_evaluate_single` for one candidate answer.
function check(
	evaluation: LocalizedConditionEvaluation,
	answer: Answer,
	options: LocalizedOption[] | undefined
) {
	const operator = evaluation.comparison_operator ?? '==';
	if (options) {
		if (operator === '==') return answer.options.includes(evaluation.option_id ?? '');
		const target = options.findIndex((option) => option.id === evaluation.option_id);
		return answer.rank !== undefined && target >= 0 && compare(operator, answer.rank, target);
	}
	if (operator === '==') {
		return normalizeMatch(answer.text) === normalizeMatch(String(evaluation.trigger_value ?? ''));
	}
	const left = toNumber(answer.text);
	const right = toNumber(evaluation.trigger_value);
	return left !== undefined && right !== undefined && compare(operator, left, right);
}

// Left to right, as the library combines checks and blocks.
function fold<T>(items: T[], verdict: (item: T) => boolean, connector: (item: T) => unknown) {
	let result = verdict(items[0]);
	for (let index = 1; index < items.length; index++) {
		const next = verdict(items[index]);
		result = connector(items[index - 1]) === 'OR' ? result || next : result && next;
	}
	return result;
}

// Mirrors the library's `_only_matched`: an exclusive block on a multiple-choice
// answer also needs every ticked option to be one it matches with '=='.
function onlyMatched(block: LocalConditionBlock, answer: Answer) {
	const matched = new Set(
		block.evaluation
			.filter((evaluation) => (evaluation.comparison_operator ?? '==') === '==')
			.map((evaluation) => evaluation.option_id)
	);
	return answer.options.every((id) => matched.has(id));
}

function fires(rule: LocalCondition, answer: Answer, options: LocalizedOption[] | undefined) {
	return fold(
		rule.blocks,
		(block: LocalConditionBlock) => {
			let result = fold(
				block.evaluation,
				(evaluation) => check(evaluation, answer, options),
				(evaluation) => evaluation.combine_next
			);
			if (block.exclusive && answer.ticked) result &&= onlyMatched(block, answer);
			return block.negated ? !result : result;
		},
		(block) => block.combine_next
	);
}

// Every answer worth trying: one per class of answers the checks tell apart.
function candidateAnswers(source: GuideQuestion, rules: LocalCondition[]): Answer[] | undefined {
	const item = source.survey_item;
	const evaluations = rules.flatMap((rule) => rule.blocks.flatMap((block) => block.evaluation));
	const options = conditionOptions(item);
	if (options) {
		if (evaluations.some((evaluation) => !options.some(({ id }) => id === evaluation.option_id)))
			return undefined;
		// Text typed into "Other" equal to an option's is that option, already tried.
		const withOther = !!item && 'with_other' in item && !!item.with_other;
		// Runtime matching uses translated option text, so distinct ids whose
		// labels casefold alike are not distinguishable in that language.
		const languages = new Set(options.flatMap((option) => Object.keys(option.text ?? {})));
		for (const language of languages) {
			const labels = options.map((option) => normalizeMatch(option.text?.[language] ?? ''));
			if (new Set(labels).size !== labels.length) return undefined;
		}
		const ids = options.map(({ id }) => id ?? '');
		if (item?.type === 'checkbox') {
			const choices = withOther ? [...ids, OTHER] : ids;
			if (choices.length > MAX_CHECKBOX_OPTIONS) return undefined;
			// Any non-empty selection.
			return Array.from({ length: 2 ** choices.length - 1 }, (_, mask) => {
				const ticked = choices.filter((_, bit) => (mask + 1) & (1 << bit));
				return { text: '', options: ticked, ticked: true, other: ticked.includes(OTHER) };
			});
		}
		return [
			...ids.map((id, rank) => ({ text: '', options: [id], rank })),
			...(withOther ? [{ text: '', options: [OTHER], other: true }] : [])
		];
	}
	if (item?.type === 'number' || item?.type === 'slider') {
		const triggers = evaluations.map((evaluation) => toNumber(evaluation.trigger_value));
		if (triggers.some((trigger) => trigger === undefined)) return undefined;
		const points = [...new Set(triggers as number[])].sort((a, b) => a - b);
		if (!points.length) return undefined;
		// Each threshold, and a point in every interval around them.
		const numbers = [
			points[0] - 1,
			...points.flatMap((point, index) =>
				index ? [(points[index - 1] + point) / 2, point] : [point]
			),
			points[points.length - 1] + 1
		];
		return numbers.map((number) => ({ text: String(number), options: [] }));
	}
	if (item) return undefined;
	// An open answer: one matching each value, and one matching none -- which is
	// not a number either, so order comparisons on open answers never prove anything.
	const texts = evaluations.map((evaluation) => String(evaluation.trigger_value ?? ''));
	return [...texts, '\u0000none of them'].map((text) => ({ text, options: [] }));
}

// The question a condition skips `owner` on, when the condition can be proven
// about: skip-question, every block a match on the main answer of one question
// asked before `owner`. A grid's rows are rated independently, which the
// enumeration of answers does not cover, so a block reading one never counts.
function readsOneQuestion(rule: LocalCondition, owner: GuideQuestion) {
	if (rule.action !== 'skip_question' || !rule.blocks.length) return undefined;
	const sourceId = rule.blocks[0].question_context.questionId;
	const provable = rule.blocks.every(
		(block) =>
			block.trigger_type !== 'classification' &&
			block.question_context.questionId === sourceId &&
			(block.question_context.part ?? 'main') === 'main' &&
			!block.question_context.row &&
			block.evaluation.length > 0
	);
	return provable && sourceId !== owner.id ? sourceId : undefined;
}

export function findAlternatives(
	questions: GuideQuestion[],
	questionById: (id: string) => GuideQuestion | undefined
): Alternatives | undefined {
	if (questions.length < 2) return undefined;
	for (const firstRule of questions[0].conditions) {
		const sourceId = readsOneQuestion(firstRule, questions[0]);
		const source = sourceId ? questionById(sourceId) : undefined;
		if (!sourceId || !source) continue;
		const options = conditionOptions(source.survey_item);
		const prove = (rules: LocalCondition[]) => {
			const answers = candidateAnswers(source, rules);
			if (!answers?.length) return undefined;
			const asked = answers.map(
				(answer) => rules.filter((rule) => !fires(rule, answer, options)).length
			);
			if (asked.some((count, index) => !answers[index].other && count > 1)) return undefined;
			return {
				exhaustive: asked.every((count) => count > 0),
				other: asked.some((count) => count > 1)
			};
		};
		// A growing group must remain pairwise exclusive at every step. Trying
		// all its rules together also catches numeric thresholds between checks.
		const rules = [firstRule];
		for (const question of questions.slice(1)) {
			const rule = question.conditions.find(
				(candidate) =>
					readsOneQuestion(candidate, question) === sourceId && prove([...rules, candidate])
			);
			if (!rule) break;
			rules.push(rule);
		}
		if (rules.length !== questions.length) continue;
		return {
			sourceId,
			rules: Object.fromEntries(questions.map((question, index) => [question.id, rules[index]])),
			...prove(rules)!
		};
	}
	return undefined;
}
