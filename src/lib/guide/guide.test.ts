import { describe, expect, it } from 'vitest';

import type { LocalizedInterviewGuide } from '$lib/api/types.gen';
import { zLocalizedQuestion } from '$lib/api/zod.gen';

import {
	conditionRowLabel,
	mayGoUnasked,
	newCondition,
	validateGuideConditions
} from './conditions';
import { countUntranslated, isUntranslated, pick, QUESTION_TEXT_FIELDS } from './localized';
import { localGuide, localizeRenderedQuestion, mapToLocal, newQuestion } from './normalize';
import { renderLocal } from './render';

// The editor holds the guide with its text per language; these pin that it
// sends back what it was given, renders one language the way the server does,
// and that a condition on a choice names the option rather than its wording.

const RADIO = 'aaaaaaaa-0000-4000-8000-000000000001';
const GATED = 'aaaaaaaa-0000-4000-8000-000000000002';
const SECTION = 'aaaaaaaa-0000-4000-8000-000000000003';
const NEVER = 'aaaaaaaa-0000-4000-8000-000000000004';
const OFTEN = 'aaaaaaaa-0000-4000-8000-000000000005';
const CONDITION = 'aaaaaaaa-0000-4000-8000-000000000006';

function guide(): LocalizedInterviewGuide {
	return {
		framing: { EN: 'Framing', DA: 'Ramme' },
		introduction: { EN: 'Hello' },
		outro: { EN: 'Bye', DA: 'Farvel' },
		timed_messages: [],
		ai_generated_sections: 0,
		extra_variables: [],
		question_sections: [
			{
				id: SECTION,
				description: { EN: 'Section', DA: 'Afsnit' },
				shuffle: false,
				ai_generated_questions: { n: 0, max_probes_n: null, max_probes_time: null },
				questions: [
					{
						id: RADIO,
						main_question: { EN: 'How often?', DA: 'Hvor ofte?' },
						survey_item: {
							type: 'radio',
							options: [
								{ id: OFTEN, text: { EN: 'Often', DA: 'Ofte' } },
								{ id: NEVER, text: { EN: 'Never', DA: 'Aldrig' } }
							]
						}
					},
					{
						id: GATED,
						main_question: { EN: 'Why?' },
						probes: [{ EN: 'Tell me more', DA: 'Fortæl mere' }],
						conditions: [
							{
								id: CONDITION,
								action: 'skip_question',
								blocks: [
									{
										question_context: { question_id: RADIO, question_index: [0, 0], part: 'main' },
										trigger_type: 'match',
										evaluation: [{ option_id: NEVER, comparison_operator: '==' }]
									}
								]
							}
						]
					}
				]
			}
		]
	};
}

describe('text', () => {
	it('picks the first language that has text', () => {
		expect(pick({ EN: 'Hi', DA: '' }, ['DA', 'EN'])).toBe('Hi');
		expect(pick({}, ['DA', 'EN'])).toBe('');
	});

	it('is untranslated only when another language has text', () => {
		expect(isUntranslated({ EN: 'Hi' }, 'DA')).toBe(true);
		expect(isUntranslated({ EN: 'Hi', DA: 'Hej' }, 'DA')).toBe(false);
		expect(isUntranslated({}, 'DA')).toBe(false);
	});
});

describe('mapToLocal / localGuide', () => {
	it('sends back the text of every language', () => {
		const { top, sections, questions } = mapToLocal(guide());
		const sent = localGuide(top, sections, questions);

		const [radio, gated] = sent.question_sections![0].questions!;
		expect(sent.framing).toEqual({ EN: 'Framing', DA: 'Ramme' });
		expect(radio.main_question).toEqual({ EN: 'How often?', DA: 'Hvor ofte?' });
		expect(gated.probes).toEqual([{ EN: 'Tell me more', DA: 'Fortæl mere' }]);
	});

	it('keeps the option a condition names, and its position from the id', () => {
		const { top, sections, questions } = mapToLocal(guide());
		const [, gated] = localGuide(top, sections, questions).question_sections![0].questions!;

		const condition = gated.conditions![0].blocks[0];
		expect(condition.question_context).toMatchObject({
			question_id: RADIO,
			question_index: [0, 0]
		});
		expect(condition.evaluation[0]).toMatchObject({ option_id: NEVER, trigger_value: null });
	});

	it('drops the option when the target is no longer a choice', () => {
		const { top, sections, questions } = mapToLocal(guide());
		questions[SECTION][0].survey_item = null;

		const [, gated] = localGuide(top, sections, questions).question_sections![0].questions!;

		expect(gated.conditions![0].blocks[0].evaluation[0]).toMatchObject({
			option_id: null,
			trigger_value: ''
		});
	});
});

describe('several conditions on a question', () => {
	function withTwoConditions() {
		const { top, sections, questions } = mapToLocal(guide());
		const gated = questions[SECTION][1];
		gated.conditions.push(
			newCondition(sections, questions, { sectionId: SECTION, questionId: GATED })
		);
		gated.conditions[1].action = 'skip_probes';
		return { top, sections, questions, gated };
	}

	it('keeps each with its own action and id on save', () => {
		const { top, sections, questions, gated } = withTwoConditions();
		const [, sent] = localGuide(top, sections, questions).question_sections![0].questions!;

		expect(sent.conditions!.map((c) => [c.id, c.action])).toEqual([
			[CONDITION, 'skip_question'],
			[gated.conditions[1].id, 'skip_probes']
		]);
		// A new block reads the guide's first question.
		expect(sent.conditions![1].blocks[0].question_context.question_id).toBe(RADIO);
	});

	it('validates the blocks of every one', () => {
		const { sections, questions, gated } = withTwoConditions();
		gated.conditions[1].blocks[0].evaluation[0].option_id = 'gone';

		expect(validateGuideConditions(sections, questions).invalidQuestionIds).toEqual([GATED]);
	});
});

describe('renderLocal', () => {
	it('renders one language, untranslated text from the next', () => {
		const { top, sections, questions } = mapToLocal(guide());
		const rendered = renderLocal(top, sections, questions, ['DA', 'EN']);

		expect(rendered.guide.introduction).toBe('Hello');
		expect(rendered.guide.outro).toBe('Farvel');
		const [radio, gated] = rendered.questions[SECTION];
		expect(radio.survey_item).toMatchObject({ options: ['Ofte', 'Aldrig'] });
		expect(gated.main_question).toBe('Why?');
	});

	it('renders the name for "Other" in the language, unset as unset', () => {
		const { top, sections, questions } = mapToLocal(guide());
		const radio = questions[SECTION][0];
		const item = () => renderLocal(top, sections, questions, ['DA', 'EN']).questions[SECTION][0];

		expect(item().survey_item).toMatchObject({ other_label: null });
		if (radio.survey_item?.type !== 'radio') throw new Error('expected a radio item');
		radio.survey_item.other_label = { EN: 'Something else', DA: 'Noget andet' };
		expect(item().survey_item).toMatchObject({ other_label: 'Noget andet' });
	});

	it("writes the option's text in the language into the trigger", () => {
		const { top, sections, questions } = mapToLocal(guide());

		for (const [language, never] of [
			['EN', 'Never'],
			['DA', 'Aldrig']
		]) {
			const { guide: rendered } = renderLocal(top, sections, questions, [language, 'EN']);
			const gated = rendered.question_sections![0].questions![1];
			expect(gated.conditions![0].blocks[0].evaluation[0].trigger_value).toBe(never);
			expect(gated.conditions![0].blocks[0].question_context.question_id).toBe(RADIO);
		}
	});
});

// The guide with its radio question turned into a Likert scale, and the gated
// question's condition comparing the answer with "Never" by `operator`.
function likertGuide(operator: '==' | '<' | '<=' | '>' | '>=', type = 'likert') {
	const { top, sections, questions } = mapToLocal(guide());
	const [scale, gated] = questions[SECTION];
	if (scale.survey_item && 'options' in scale.survey_item) {
		scale.survey_item = {
			...scale.survey_item,
			type
		} as typeof scale.survey_item;
	}
	gated.conditions[0].blocks[0].evaluation[0].comparison_operator = operator;
	return { top, sections, questions };
}

describe('Likert order comparisons', () => {
	it('render the scale in the language', () => {
		const { top, sections, questions } = likertGuide('>=');
		const { guide: rendered } = renderLocal(top, sections, questions, ['DA', 'EN']);
		const evaluation =
			rendered.question_sections![0].questions![1].conditions![0].blocks[0].evaluation[0];

		expect(evaluation).toMatchObject({
			trigger_value: 'Aldrig',
			comparison_operator: '>=',
			scale: ['Ofte', 'Aldrig']
		});
	});

	it('render no scale for a match', () => {
		const { top, sections, questions } = likertGuide('==');
		const { guide: rendered } = renderLocal(top, sections, questions, ['EN']);
		const evaluation =
			rendered.question_sections![0].questions![1].conditions![0].blocks[0].evaluation[0];

		expect(evaluation.scale).toBeNull();
	});

	it('are kept on save', () => {
		const { top, sections, questions } = likertGuide('>');
		const [, gated] = localGuide(top, sections, questions).question_sections![0].questions!;

		expect(gated.conditions![0].blocks[0].evaluation[0]).toMatchObject({
			option_id: NEVER,
			comparison_operator: '>'
		});
	});

	it('fall back to a match when the target is a radio question', () => {
		const { top, sections, questions } = likertGuide('>', 'radio');
		const [, gated] = localGuide(top, sections, questions).question_sections![0].questions!;

		expect(gated.conditions![0].blocks[0].evaluation[0]).toMatchObject({
			option_id: NEVER,
			comparison_operator: '=='
		});
	});
});

describe('validateGuideConditions', () => {
	it('flags a condition whose option was deleted', () => {
		const { sections, questions } = mapToLocal(guide());
		const radio = questions[SECTION][0];
		if (radio.survey_item && 'options' in radio.survey_item) {
			radio.survey_item.options.splice(1, 1);
		}

		expect(validateGuideConditions(sections, questions).invalidQuestionIds).toEqual([GATED]);
	});

	it('accepts the guide as loaded', () => {
		const { sections, questions } = mapToLocal(guide());
		expect(validateGuideConditions(sections, questions).invalidQuestionIds).toEqual([]);
	});
});

describe('mayGoUnasked', () => {
	const reads = (questionId: string) => ({ sectionId: SECTION, questionId });

	it('flags a question a rule can skip before it is asked', () => {
		const { sections, questions } = mapToLocal(guide());
		expect(mayGoUnasked(reads(GATED), sections, questions)).toBe(true);
	});

	it('leaves an unconditional question alone', () => {
		const { sections, questions } = mapToLocal(guide());
		expect(mayGoUnasked(reads(RADIO), sections, questions)).toBe(false);
	});

	it('ignores a rule reading only its own question', () => {
		const { sections, questions } = mapToLocal(guide());
		const gated = questions[SECTION][1];
		gated.conditions[0].blocks[0].question_context.questionId = GATED;
		expect(mayGoUnasked(reads(GATED), sections, questions)).toBe(false);
	});

	it('flags a question an earlier rule can skip the section past', () => {
		const { sections, questions } = mapToLocal(guide());
		const [radio, gated] = questions[SECTION];
		radio.conditions = [{ ...gated.conditions[0], action: 'skip_section' }];
		gated.conditions = [];
		expect(mayGoUnasked(reads(GATED), sections, questions)).toBe(true);
	});
});

describe('countUntranslated', () => {
	it('counts the text another language has and this one lacks', () => {
		const { top, sections, questions } = mapToLocal(guide());
		// DA lacks the introduction and the gated question's main question.
		expect(countUntranslated(top, sections, questions, 'DA')).toBe(2);
		expect(countUntranslated(top, sections, questions, 'EN')).toBe(0);
	});

	it('counts a name for "Other" written in another language', () => {
		const { top, sections, questions } = mapToLocal(guide());
		const radio = questions[SECTION][0];
		if (radio.survey_item?.type !== 'radio') throw new Error('expected a radio item');
		radio.survey_item.other_label = { EN: 'Something else' };
		expect(countUntranslated(top, sections, questions, 'DA')).toBe(3);
	});
});

describe('localizeRenderedQuestion', () => {
	it("makes the assistant's text the language's, options with ids", () => {
		const q = localizeRenderedQuestion(
			{
				main_question: 'Hvor ofte?',
				probes: ['Hvorfor?'],
				survey_item: { type: 'radio', options: ['Ofte', 'Aldrig'] }
			},
			'DA'
		);

		expect(q.main_question).toEqual({ DA: 'Hvor ofte?' });
		expect(q.probes).toEqual([{ DA: 'Hvorfor?' }]);
		const options = q.survey_item && 'options' in q.survey_item ? q.survey_item.options : [];
		expect(options.map((o) => o.text)).toEqual([{ DA: 'Ofte' }, { DA: 'Aldrig' }]);
		expect(new Set(options.map((o) => o.id)).size).toBe(2);
		expect(q.conditions).toEqual([]);
	});
});

describe('the editor knows every question field', () => {
	// Everything on a question that is not text, and so is shared by every
	// language. A field the library adds to `LocalizedQuestion` fails this until
	// it is placed in one list or the other -- and, if it holds text, handled by
	// questionTexts, normalize and render.
	const SHARED_FIELDS = [
		'id',
		'max_probes_n',
		'max_probes_time',
		'can_answer',
		'check_if_answered',
		'check_if_exhausted',
		'can_skip',
		'shuffle',
		'create_segue',
		'exclude_from_history',
		'references',
		'user_image',
		'conditions',
		'probing_context',
		'probe_steering'
	];

	it('is text or shared', () => {
		expect([...QUESTION_TEXT_FIELDS, ...SHARED_FIELDS].sort()).toEqual(
			Object.keys(zLocalizedQuestion.shape).sort()
		);
	});
});

describe('newQuestion / normalize defaults', () => {
	it('probes three times by default', () => {
		expect(newQuestion().max_probes_n).toBe(3);
	});

	it('draws on the suggested probes loosely by default', () => {
		expect(newQuestion().probe_steering).toBe('loose');
	});

	it('does not probe a survey item, as the library does', () => {
		const q = localizeRenderedQuestion(
			{ main_question: 'Pick', survey_item: { type: 'radio', options: ['A'] } },
			'EN'
		);
		expect(q.max_probes_n).toBe(0);
	});
});

// The guide's first question as a checkbox, with the gated question's block
// reading it "and nothing else".
function exclusiveGuide(type = 'checkbox') {
	const { top, sections, questions } = mapToLocal(guide());
	const [pets, gated] = questions[SECTION];
	if (pets.survey_item && 'options' in pets.survey_item) {
		pets.survey_item = { ...pets.survey_item, type } as typeof pets.survey_item;
	}
	gated.conditions[0].blocks[0].exclusive = true;
	return { top, sections, questions };
}

describe('exclusive checkbox blocks', () => {
	it('are kept on save and in the rendering', () => {
		const { top, sections, questions } = exclusiveGuide();
		const [, saved] = localGuide(top, sections, questions).question_sections![0].questions!;
		const { guide: rendered } = renderLocal(top, sections, questions, ['EN']);

		expect(saved.conditions![0].blocks[0].exclusive).toBe(true);
		expect(rendered.question_sections![0].questions![1].conditions![0].blocks[0].exclusive).toBe(
			true
		);
	});

	it('are dropped when the target is no longer a checkbox', () => {
		const { top, sections, questions } = exclusiveGuide('radio');
		const [, saved] = localGuide(top, sections, questions).question_sections![0].questions!;
		const { guide: rendered } = renderLocal(top, sections, questions, ['EN']);

		expect(saved.conditions![0].blocks[0].exclusive).toBe(false);
		expect(rendered.question_sections![0].questions![1].conditions![0].blocks[0].exclusive).toBe(
			false
		);
	});

	it('start off', () => {
		const condition = newCondition([], {}, { sectionId: SECTION, questionId: GATED });
		expect(condition.blocks[0].exclusive).toBe(false);
	});
});

const ROW = 'aaaaaaaa-0000-4000-8000-000000000007';

// The guide's first question as a one-row grid rated on its options, and the
// gated question's block reading `row` of it.
function gridGuide(row: string | null, operator: '==' | '<' | '<=' | '>' | '>=' = '==') {
	const { top, sections, questions } = mapToLocal(guide());
	const [grid, gated] = questions[SECTION];
	if (grid.survey_item && 'options' in grid.survey_item) {
		grid.survey_item = {
			type: 'likert_grid',
			options: grid.survey_item.options,
			rows: [{ id: ROW, text: { EN: 'Sandbags', DA: 'Sandsække' }, required: true }],
			shuffle_rows: false
		} as typeof grid.survey_item;
	}
	const block = gated.conditions[0].blocks[0];
	block.question_context.row = row;
	block.evaluation[0].comparison_operator = operator;
	return { top, sections, questions };
}

describe('grid conditions', () => {
	it('keep their row and scale on save and in the rendering', () => {
		const { top, sections, questions } = gridGuide(ROW, '>=');
		const saved = localGuide(top, sections, questions);
		const { guide: rendered } = renderLocal(top, sections, questions, ['DA', 'EN']);

		const savedBlock = saved.question_sections![0].questions![1].conditions![0].blocks[0];
		expect(savedBlock.question_context.row).toBe(ROW);
		expect(savedBlock.evaluation[0]).toMatchObject({ option_id: NEVER, comparison_operator: '>=' });

		const renderedBlock = rendered.question_sections![0].questions![1].conditions![0].blocks[0];
		expect(renderedBlock.question_context.row).toBe(ROW);
		expect(renderedBlock.evaluation[0]).toMatchObject({
			trigger_value: 'Aldrig',
			scale: ['Ofte', 'Aldrig']
		});
	});

	it.each(['any', 'every'])('read %s row, and load back', (row) => {
		const { top, sections, questions } = gridGuide(row);
		const reloaded = mapToLocal(localGuide(top, sections, questions));

		expect(reloaded.questions[SECTION][1].conditions[0].blocks[0].question_context.row).toBe(row);
		expect(
			validateGuideConditions(reloaded.sections, reloaded.questions).invalidQuestionIds
		).toEqual([]);
	});

	it('are flagged without a row, or with one that was deleted', () => {
		const unpicked = gridGuide(null);
		expect(
			validateGuideConditions(unpicked.sections, unpicked.questions).invalidQuestionIds
		).toEqual([GATED]);

		const deleted = gridGuide('aaaaaaaa-0000-4000-8000-0000000000ff');
		expect(validateGuideConditions(deleted.sections, deleted.questions).invalidQuestionIds).toEqual(
			[GATED]
		);
	});

	it('drop the row when the target is no longer a grid', () => {
		const { top, sections, questions } = gridGuide(ROW);
		const radio = questions[SECTION][0];
		radio.survey_item = guide().question_sections![0].questions![0]
			.survey_item as typeof radio.survey_item;
		const [, saved] = localGuide(top, sections, questions).question_sections![0].questions!;

		expect(saved.conditions![0].blocks[0].question_context.row).toBeNull();
	});

	it('label the row they read', () => {
		const { questions } = gridGuide(ROW);
		const item = questions[SECTION][0].survey_item;

		expect(conditionRowLabel(ROW, item, ['DA'])).toBe('row “Sandsække”');
		expect(conditionRowLabel('every', item)).toBe('every row');
		expect(conditionRowLabel('nope', item)).toBe('missing row');
		expect(conditionRowLabel(null, guide().question_sections![0].questions![0].survey_item)).toBe(
			undefined
		);
	});
});
