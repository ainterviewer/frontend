import { describe, expect, it } from 'vitest';

import type { LocalizedConditionEvaluation } from '$lib/api/types.gen';

import { findAlternatives } from './branches';
import { newQuestion } from './normalize';
import type { GuideQuestion, LocalCondition } from './types';

function skipIf(
	source: GuideQuestion,
	evaluation: LocalizedConditionEvaluation[],
	extra: Partial<LocalCondition['blocks'][number]> = {}
): LocalCondition {
	return {
		id: crypto.randomUUID(),
		action: 'skip_question',
		blocks: [
			{
				question_context: { sectionId: 's', questionId: source.id, part: 'main' },
				trigger_type: 'match',
				evaluation,
				...extra
			}
		]
	};
}

function setup(item: GuideQuestion['survey_item']) {
	const source = { ...newQuestion(), survey_item: item };
	const first = newQuestion();
	const second = newQuestion();
	const byId = (id: string) => [source, first, second].find((question) => question.id === id);
	const find = () => findAlternatives([first, second], byId);
	return { source, first, second, find };
}

const radio = {
	type: 'radio' as const,
	options: [
		{ id: 'student', text: { en: 'Student' } },
		{ id: 'researcher', text: { en: 'Researcher' } },
		{ id: 'other', text: { en: 'Other' } }
	]
};

describe('findAlternatives', () => {
	it('pairs complementary thresholds on a number', () => {
		const { source, first, second, find } = setup({ type: 'number' });
		first.conditions = [skipIf(source, [{ trigger_value: 18, comparison_operator: '>=' }])];
		second.conditions = [skipIf(source, [{ trigger_value: 18, comparison_operator: '<' }])];
		expect(find()).toMatchObject({ sourceId: source.id, exhaustive: true });
	});

	it('pairs overlapping thresholds, but not as exhaustive', () => {
		const { source, first, second, find } = setup({ type: 'number' });
		first.conditions = [skipIf(source, [{ trigger_value: 18, comparison_operator: '>=' }])];
		second.conditions = [skipIf(source, [{ trigger_value: 21, comparison_operator: '<' }])];
		expect(find()).toMatchObject({ exhaustive: false });
	});

	it('leaves a gap between thresholds unpaired', () => {
		const { source, first, second, find } = setup({ type: 'number' });
		first.conditions = [skipIf(source, [{ trigger_value: 21, comparison_operator: '>=' }])];
		second.conditions = [skipIf(source, [{ trigger_value: 18, comparison_operator: '<' }])];
		expect(find()).toBeUndefined();
	});

	it('never pairs order comparisons on an open answer', () => {
		const { source, first, second, find } = setup(null);
		first.conditions = [skipIf(source, [{ trigger_value: 18, comparison_operator: '>=' }])];
		second.conditions = [skipIf(source, [{ trigger_value: 18, comparison_operator: '<' }])];
		expect(find()).toBeUndefined();
	});

	it('pairs an option and its negation on an open answer', () => {
		const { source, first, second, find } = setup(null);
		first.conditions = [skipIf(source, [{ trigger_value: 'Yes' }])];
		second.conditions = [skipIf(source, [{ trigger_value: 'Yes' }], { negated: true })];
		expect(find()).toMatchObject({ exhaustive: true });
	});

	it('pairs single-choice options that split the answers', () => {
		const { source, first, second, find } = setup(radio);
		first.conditions = [skipIf(source, [{ option_id: 'student' }])];
		second.conditions = [
			skipIf(source, [{ option_id: 'researcher', combine_next: 'OR' }, { option_id: 'other' }])
		];
		expect(find()).toMatchObject({ exhaustive: true });
	});

	it('does not pair choices that leave an answer asking both', () => {
		const { source, first, second, find } = setup(radio);
		first.conditions = [skipIf(source, [{ option_id: 'student' }])];
		second.conditions = [skipIf(source, [{ option_id: 'researcher' }])];
		expect(find()).toBeUndefined();
	});

	it('pairs a multiple choice only on one option and its negation', () => {
		const { source, first, second, find } = setup({ ...radio, type: 'checkbox' });
		first.conditions = [skipIf(source, [{ option_id: 'student' }])];
		second.conditions = [skipIf(source, [{ option_id: 'student' }], { negated: true })];
		// Not picking "Student" skips the second; picking it skips the first.
		expect(find()).toMatchObject({ exhaustive: true });
		second.conditions = [skipIf(source, [{ option_id: 'researcher' }], { negated: true })];
		expect(find()).toBeUndefined();
	});

	it('reads "and nothing else" on a multiple choice', () => {
		const { source, first, second, find } = setup({ ...radio, type: 'checkbox' });
		// Skip unless only "Student" is ticked; skip if "Student" is ticked at all.
		first.conditions = [
			skipIf(source, [{ option_id: 'student' }], { negated: true, exclusive: true })
		];
		second.conditions = [skipIf(source, [{ option_id: 'student' }])];
		// "Student" with anything else skips both.
		expect(find()).toMatchObject({ exhaustive: false });
		// Skip if only "Student" is ticked; skip unless "Student" is ticked at all:
		// "Student" with anything else skips neither.
		first.conditions = [skipIf(source, [{ option_id: 'student' }], { exclusive: true })];
		second.conditions = [skipIf(source, [{ option_id: 'student' }], { negated: true })];
		expect(find()).toBeUndefined();
	});

	it('ignores "and nothing else" on a single choice', () => {
		const { source, first, second, find } = setup(radio);
		first.conditions = [skipIf(source, [{ option_id: 'student' }], { exclusive: true })];
		second.conditions = [skipIf(source, [{ option_id: 'student' }], { negated: true })];
		expect(find()).toMatchObject({ exhaustive: true });
	});

	it('keeps a fork that an answer typed into "Other" escapes, flagged', () => {
		const roles = {
			type: 'radio' as const,
			with_other: true,
			options: radio.options.slice(0, 2)
		};
		const { source, first, second, find } = setup(roles);
		first.conditions = [skipIf(source, [{ option_id: 'student' }])];
		second.conditions = [skipIf(source, [{ option_id: 'researcher' }])];
		// "Other" fires neither, and is asked both.
		expect(find()).toMatchObject({ exhaustive: true, other: true });
		// "Other" is not "Student", so the negation fires on it.
		second.conditions = [skipIf(source, [{ option_id: 'student' }], { negated: true })];
		expect(find()).toMatchObject({ exhaustive: true, other: false });
	});

	it('tries "Other" alongside ticked options on a multiple choice', () => {
		const tools = { ...radio, type: 'checkbox' as const, with_other: true };
		const { source, first, second, find } = setup(tools);
		// Skip unless only "Student" is ticked; skip if "Student" is ticked at all.
		first.conditions = [
			skipIf(source, [{ option_id: 'student' }], { negated: true, exclusive: true })
		];
		second.conditions = [skipIf(source, [{ option_id: 'student' }])];
		expect(find()).toMatchObject({ exhaustive: false, other: false });
		// Ticking "Student" or "Researcher", or neither: "Other" alone escapes both.
		first.conditions = [skipIf(source, [{ option_id: 'student' }])];
		second.conditions = [
			skipIf(source, [{ option_id: 'researcher', combine_next: 'OR' }, { option_id: 'other' }])
		];
		expect(find()).toMatchObject({ other: true });
	});

	it('counts "Other" among the options it enumerates', () => {
		const options = Array.from({ length: 8 }, (_, index) => ({
			id: `option-${index}`,
			text: { en: `Option ${index}` }
		}));
		const { source, first, second, find } = setup({ type: 'checkbox', options });
		first.conditions = [skipIf(source, [{ option_id: 'option-0' }])];
		second.conditions = [skipIf(source, [{ option_id: 'option-0' }], { negated: true })];
		expect(find()).toBeDefined();
		const { find: findWithOther, ...withOther } = setup({
			type: 'checkbox',
			options,
			with_other: true
		});
		withOther.first.conditions = [skipIf(withOther.source, [{ option_id: 'option-0' }])];
		withOther.second.conditions = [
			skipIf(withOther.source, [{ option_id: 'option-0' }], { negated: true })
		];
		expect(findWithOther()).toBeUndefined();
	});

	it('compares Likert answers by their place on the scale', () => {
		const { source, first, second, find } = setup({ ...radio, type: 'likert' });
		first.conditions = [skipIf(source, [{ option_id: 'researcher', comparison_operator: '>=' }])];
		second.conditions = [skipIf(source, [{ option_id: 'student', comparison_operator: '>' }])];
		expect(find()).toBeUndefined();
		second.conditions = [skipIf(source, [{ option_id: 'researcher', comparison_operator: '<' }])];
		expect(find()).toMatchObject({ exhaustive: true });
	});

	it('never pairs classifications', () => {
		const { source, first, second, find } = setup(null);
		first.conditions = [skipIf(source, [{ trigger_value: 'urgent' }])];
		second.conditions = [
			skipIf(source, [{ trigger_value: 'urgent' }], {
				negated: true,
				trigger_type: 'classification'
			})
		];
		expect(find()).toBeUndefined();
	});

	it('needs both conditions to read the same question', () => {
		const { source, first, second, find } = setup({ type: 'number' });
		const other = { ...newQuestion(), survey_item: { type: 'number' as const } };
		first.conditions = [skipIf(source, [{ trigger_value: 18, comparison_operator: '>=' }])];
		second.conditions = [skipIf(other, [{ trigger_value: 18, comparison_operator: '<' }])];
		expect(find()).toBeUndefined();
	});
});

describe('grouped alternatives', () => {
	function choices(type: 'radio' | 'checkbox' = 'radio', with_other = false) {
		const options = ['Speed', 'Ease', 'Cost', 'Reliability'].map((id) => ({
			id,
			text: { en: id }
		}));
		const source = { ...newQuestion(), survey_item: { type, options, with_other } };
		const questions = options.map(({ id }) => ({
			...newQuestion(),
			conditions: [skipIf(source, [{ option_id: id }], { negated: true })]
		}));
		const find = (group = questions) =>
			findAlternatives(group, (id) => (id === source.id ? source : undefined));
		return { source, questions, find };
	}

	it('proves four single-choice branches exhaustive together, but not in pairs', () => {
		const { source, questions, find } = choices();
		expect(find(questions.slice(0, 2))).toMatchObject({ exhaustive: false });
		expect(find()).toMatchObject({ sourceId: source.id, exhaustive: true, other: false });
		expect(Object.keys(find()!.rules)).toEqual(questions.map(({ id }) => id));
	});

	it('keeps a partial group non-exhaustive', () => {
		const { questions, find } = choices();
		expect(find(questions.slice(0, 3))).toMatchObject({ exhaustive: false });
	});

	it('rejects a group whose later branch overlaps an earlier branch', () => {
		const { source, questions, find } = choices();
		questions[3].conditions = [skipIf(source, [{ option_id: 'Speed' }], { negated: true })];
		expect(find()).toBeUndefined();
	});

	it('does not mistake multiple choice for mutually exclusive options', () => {
		expect(choices('checkbox').find()).toBeUndefined();
	});

	it('counts an unmatched Other answer as skipping all four branches', () => {
		expect(choices('radio', true).find()).toMatchObject({ exhaustive: false, other: false });
	});
});

describe('runtime text matching parity', () => {
	it('does not treat a literal pipe as multiple answers', () => {
		const { source, first, second, find } = setup(null);
		first.conditions = [skipIf(source, [{ trigger_value: 'A' }])];
		second.conditions = [skipIf(source, [{ trigger_value: 'A|B' }], { negated: true })];
		// A|B is not A: both questions run, so there is no exclusive fork.
		expect(find()).toBeUndefined();
	});

	it.each([
		['Straße', 'STRASSE'],
		['ΟΣ', 'ος'],
		['ﬃ', 'FFI'],
		['\u0085Yes\u001c', 'yes']
	])('proves complementary checks for %s and %s', (firstValue, secondValue) => {
		const { source, first, second, find } = setup(null);
		first.conditions = [skipIf(source, [{ trigger_value: firstValue }])];
		second.conditions = [skipIf(source, [{ trigger_value: secondValue }], { negated: true })];
		expect(find()).toMatchObject({ exhaustive: true });
	});

	it('does not strip a byte-order mark that Python treats as text', () => {
		const { source, first, second, find } = setup(null);
		first.conditions = [skipIf(source, [{ trigger_value: 'yes' }])];
		second.conditions = [skipIf(source, [{ trigger_value: '\ufeffyes' }], { negated: true })];
		expect(find()).toBeUndefined();
	});

	it('leaves conditions on a deleted option unfolded', () => {
		const { source, first, second, find } = setup(radio);
		first.conditions = [skipIf(source, [{ option_id: 'gone' }])];
		second.conditions = [skipIf(source, [{ option_id: 'gone' }], { negated: true })];
		expect(find()).toBeUndefined();
	});

	it('does not prove exclusivity for labels the runtime considers equal', () => {
		const { source, first, second, find } = setup({
			type: 'radio',
			options: [
				{ id: 'a', text: { en: 'Straße' } },
				{ id: 'b', text: { en: 'STRASSE' } }
			]
		});
		first.conditions = [skipIf(source, [{ option_id: 'a' }], { negated: true })];
		second.conditions = [skipIf(source, [{ option_id: 'b' }], { negated: true })];
		expect(find()).toBeUndefined();
	});
});
