import type {
	LocalizedCondition,
	LocalizedConditionEvaluation,
	LocalizedOption,
	LocalizedText,
	QuestionContext
} from '$lib/api/types.gen';

import { pick } from './localized';
import type {
	GuideQuestion,
	GuideSection,
	LocalCondition,
	LocalConditionBlock,
	LocalQuestionContext
} from './types';

// Resolves an id-based condition target to where it currently lives. The stored
// `sectionId` is only a hint: question ids are unique across the whole guide, so
// a question dragged into a different section is still found by the fallback
// scan and the reference follows it there instead of dangling. Everything that
// reads a target (display, validation, save, export) must go through this, since
// the stored `sectionId` is deliberately left stale rather than mutated.
// A target that no longer exists resolves to -1 / null.
export function resolveConditionTarget<Q extends { id: string }>(
	ctx: { sectionId: string; questionId: string },
	sections: { id: string }[],
	questionsMap: Record<string, Q[]>
): {
	sectionIndex: number;
	questionIndex: number;
	sectionId: string;
	question: Q | null;
} {
	const miss = { sectionIndex: -1, questionIndex: -1, sectionId: '', question: null };
	if (!ctx.questionId) return miss;

	const at = (sectionIndex: number, questionIndex: number, sectionId: string) => ({
		sectionIndex,
		questionIndex,
		sectionId,
		question: questionsMap[sectionId][questionIndex]
	});

	// Fast path: the target is still in the section it was stored under.
	const storedIdx = sections.findIndex((s) => s.id === ctx.sectionId);
	if (storedIdx >= 0) {
		const q = (questionsMap[ctx.sectionId] || []).findIndex(
			(question) => question.id === ctx.questionId
		);
		if (q >= 0) return at(storedIdx, q, ctx.sectionId);
	}

	// The question moved sections (or the stored section is gone) — find it by id.
	for (let s = 0; s < sections.length; s++) {
		const sectionId = sections[s].id;
		const q = (questionsMap[sectionId] || []).findIndex(
			(question) => question.id === ctx.questionId
		);
		if (q >= 0) return at(s, q, sectionId);
	}

	return miss;
}

// A new block reads the guide's first question, which is always at or before
// the question it is added to; `fallback` (that question) when the guide has
// none yet.
export function newConditionBlock(
	sections: { id: string }[],
	questionsMap: Record<string, { id: string }[]>,
	fallback: { sectionId: string; questionId: string }
): LocalConditionBlock {
	const first = sections[0];
	const questionId = first ? questionsMap[first.id]?.[0]?.id : undefined;
	return {
		trigger_type: 'match',
		negated: false,
		exclusive: false,
		evaluation: [{ option_id: null, trigger_value: '', comparison_operator: '==' }],
		question_context: questionId
			? { sectionId: first.id, questionId, part: 'main' }
			: { ...fallback, part: 'main' }
	};
}

// A new condition: skip the question, on one new block.
export function newCondition(
	sections: { id: string }[],
	questionsMap: Record<string, { id: string }[]>,
	fallback: { sectionId: string; questionId: string }
): LocalCondition {
	return {
		id: crypto.randomUUID(),
		action: 'skip_question',
		blocks: [newConditionBlock(sections, questionsMap, fallback)]
	};
}

// The editor's target in the API's shape: the question's id with its current
// position. The server derives the position from the id anyway. A row is
// kept only while the target is a grid: one picked on a grid stays behind
// when another question is picked instead.
export function locateContext<Q extends { id: string; survey_item?: GuideQuestion['survey_item'] }>(
	ctx: LocalQuestionContext,
	sections: { id: string }[],
	questionsMap: Record<string, Q[]>
): QuestionContext {
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const { sectionId, questionId, row, ...rest } = ctx;
	const target = resolveConditionTarget(ctx, sections, questionsMap);
	return {
		...rest,
		row: isGridItem(target.question) ? (row ?? null) : null,
		question_id: questionId,
		question_index: [target.sectionIndex, target.questionIndex]
	};
}

// Converts the API's condition targets into the editor's, adding the section
// each target question currently sits in as the lookup hint. A target missing
// from the guide keeps its id but no section, which validation then flags.
export function localizeConditions(
	apiConditions: LocalizedCondition[] | undefined,
	sections: GuideSection[],
	questionsMap: Record<string, GuideQuestion[]>
): LocalCondition[] {
	return (apiConditions ?? []).map((condition) => ({
		...condition,
		id: condition.id ?? crypto.randomUUID(),
		blocks: condition.blocks.map((block) => {
			const { question_context, ...rest } = block;
			const target = resolveConditionTarget(
				{ sectionId: '', questionId: question_context.question_id },
				sections,
				questionsMap
			);
			return {
				...rest,
				question_context: {
					part: question_context.part,
					row: question_context.row ?? null,
					sectionId: target.sectionId,
					questionId: question_context.question_id
				}
			};
		})
	}));
}

// The options a condition reading `item` names one of: a radio, checkbox or
// Likert item's, or the scale a grid's rows are rated on. A ranking has
// options too, but its answer is an order, which a condition reads as text (a
// classification instruction), like the library.
export function conditionOptions(
	item: GuideQuestion['survey_item'] | null | undefined
): LocalizedOption[] | undefined {
	return item?.type === 'radio' ||
		item?.type === 'checkbox' ||
		item?.type === 'likert' ||
		item?.type === 'likert_grid'
		? item.options
		: undefined;
}

// A grid's answer is a rating per row, so a block reading one names the row it
// reads (`row`): one by id, or 'any' / 'every' for a block met when any (every)
// row the respondent rated matches. A row left blank is unknown to the library,
// like a question never asked.
export function isGridItem(
	target: { survey_item?: GuideQuestion['survey_item'] } | null | undefined
): boolean {
	return target?.survey_item?.type === 'likert_grid';
}

// A block reading a grid names one of its rows, or any or every row. One whose
// row was deleted -- or that never had one picked -- reads nothing.
export function isConditionRowValid(
	row: string | null | undefined,
	target: GuideQuestion | null
): boolean {
	const item = target?.survey_item;
	if (item?.type !== 'likert_grid') return true;
	return row === 'any' || row === 'every' || item.rows.some((r) => r.id === row);
}

// The row a block reads, for display: "every row", or the row's text. Takes
// the grid of the editor's guide, its text per language, or of one rendering,
// its text a string. Undefined when the block reads no grid.
export function conditionRowLabel(
	row: string | null | undefined,
	item: { type?: string; rows?: GridRowText[] } | null | undefined,
	languages: string[] = []
): string | undefined {
	if (item?.type !== 'likert_grid') return undefined;
	if (row === 'any') return 'any row';
	if (row === 'every') return 'every row';
	const index = item.rows?.findIndex((r) => r.id === row) ?? -1;
	if (index < 0) return row ? 'missing row' : 'no row';
	const text = item.rows![index].text;
	return `row “${(typeof text === 'string' ? text : pick(text, languages)) || `Row ${index + 1}`}”`;
}

type GridRowText = { id?: string | null; text?: string | LocalizedText | null };

// An evaluation names an option when its target has a choice item, and holds a
// `trigger_value` otherwise -- a number, a date or a classification
// instruction, shared by every language. Picking another target leaves the
// other field behind, so the one the target does not use is dropped here. So
// is an order comparison left over from a number or a Likert scale: the
// options of a radio or checkbox item have no order, and only match with '=='.
function evaluationFor(
	evaluation: LocalizedConditionEvaluation,
	target: GuideQuestion | null
): LocalizedConditionEvaluation {
	const { option_id, trigger_value, ...rest } = evaluation;
	if (!conditionOptions(target?.survey_item)) {
		return { ...rest, option_id: null, trigger_value: trigger_value ?? '' };
	}
	return {
		...rest,
		option_id,
		trigger_value: null,
		comparison_operator: isOrdinalItem(target) ? rest.comparison_operator : '=='
	};
}

// A Likert scale's options are ordered, and so are a grid's, so a condition
// can compare an answer with one of them ("at least Agree") as well as match
// it.
export function isOrdinalItem(target: GuideQuestion | null | undefined): boolean {
	return target?.survey_item?.type === 'likert' || target?.survey_item?.type === 'likert_grid';
}

// A checkbox answer may tick several options, so a block reading one can ask
// for the options it names "and nothing else" (`exclusive`) as well as for
// them being among those ticked.
export function isMultiChoiceItem(target: GuideQuestion | null | undefined): boolean {
	return target?.survey_item?.type === 'checkbox';
}

// Inverse of localizeConditions, for saving. A missing target is blocked
// earlier by validateGuideConditions.
export function delocalizeConditions(
	localConditions: LocalCondition[] | undefined,
	sections: GuideSection[],
	questionsMap: Record<string, GuideQuestion[]>
): LocalizedCondition[] {
	return (localConditions ?? []).map((condition) => ({
		...condition,
		blocks: condition.blocks.map((block) => {
			const { question_context, evaluation, ...rest } = block;
			const target = resolveConditionTarget(question_context, sections, questionsMap);
			return {
				...rest,
				// Left behind by a target that was a checkbox; nothing else reads it.
				exclusive: (rest.exclusive ?? false) && isMultiChoiceItem(target.question),
				evaluation: evaluation.map((e) => evaluationFor(e, target.question)),
				question_context: locateContext(question_context, sections, questionsMap)
			};
		})
	}));
}

// A condition may only reference a question that appears at or before the
// question that owns it. Referencing a later question/section (or a target that
// no longer exists after reordering) is invalid, since that answer isn't
// available yet when the condition is evaluated. Self-reference is allowed.
export function isConditionTargetValid(
	ownSectionIndex: number,
	ownQuestionIndex: number,
	ctx: { sectionId: string; questionId: string },
	sections: GuideSection[],
	questionsMap: Record<string, GuideQuestion[]>
): boolean {
	// Target must still exist somewhere in the guide.
	const { sectionIndex: s, questionIndex: q } = resolveConditionTarget(ctx, sections, questionsMap);
	if (s < 0 || q < 0) return false;
	// No forward references (same question is allowed).
	if (s > ownSectionIndex) return false;
	if (s === ownSectionIndex && q > ownQuestionIndex) return false;
	return true;
}

// Whether some respondents are never asked the question a condition block
// reads, because a condition takes it out first: one of its own reading an
// earlier question, or one on an earlier question of its section that skips
// the section. For those respondents the block is unknown -- the action fires
// only if the rest of the condition decides it without that answer, and an
// undecided condition does not fire. A condition reading only its own question
// is checked after that question is answered, so it never leaves it unanswered.
// A respondent skipping the question (`can_skip`) has the same effect but is
// left out here: it is on by default and would flag every condition there is.
export function mayGoUnasked(
	ctx: { sectionId: string; questionId: string },
	sections: GuideSection[],
	questionsMap: Record<string, GuideQuestion[]>
): boolean {
	const target = resolveConditionTarget(ctx, sections, questionsMap);
	if (!target.question) return false;

	const question = target.question;
	const skipsBeforeAsking = question.conditions.some(
		(condition) =>
			(condition.action === 'skip_question' || condition.action === 'skip_section') &&
			condition.blocks.some((block) => block.question_context.questionId !== question.id)
	);
	if (skipsBeforeAsking) return true;

	return questionsMap[target.sectionId]
		.slice(0, target.questionIndex)
		.some((q) =>
			q.conditions.some(
				(condition) => condition.action === 'skip_section' && condition.blocks.length > 0
			)
		);
}

// A condition on a choice question has to name one of its options. One whose
// option was deleted -- or that never had one picked -- would match nothing.
export function isConditionOptionValid(
	evaluation: LocalizedConditionEvaluation,
	target: GuideQuestion | null
): boolean {
	const options = conditionOptions(target?.survey_item);
	if (!options) return true;
	return options.some((option) => option.id === evaluation.option_id);
}

// Whether a block names everything its target needs: an option of a choice
// question, and a row of a grid. See isConditionOptionValid and
// isConditionRowValid.
export function isConditionBlockComplete(
	block: LocalConditionBlock,
	target: GuideQuestion | null
): boolean {
	return (
		isConditionRowValid(block.question_context.row, target) &&
		block.evaluation.every((e) => isConditionOptionValid(e, target))
	);
}

// Collects the ids of questions whose conditions target a future/invalid
// question or section, or a choice option or grid row that is gone, so callers
// can block the save and highlight them.
export function validateGuideConditions(
	sections: GuideSection[],
	questionsMap: Record<string, GuideQuestion[]>
): { invalidQuestionIds: string[] } {
	const invalidQuestionIds: string[] = [];
	sections.forEach((section, sIdx) => {
		const questions = questionsMap[section.id] || [];
		questions.forEach((question, qIdx) => {
			const blocks = question.conditions.flatMap((condition) => condition.blocks);
			const hasInvalid = blocks.some((block) => {
				if (!isConditionTargetValid(sIdx, qIdx, block.question_context, sections, questionsMap)) {
					return true;
				}
				const target = resolveConditionTarget(block.question_context, sections, questionsMap);
				return !isConditionBlockComplete(block, target.question);
			});
			if (hasInvalid) invalidQuestionIds.push(question.id);
		});
	});
	return { invalidQuestionIds };
}
