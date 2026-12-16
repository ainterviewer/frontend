import { describe, expect, it } from 'vitest';

import type { LocalizedInterviewGuide } from '$lib/api/types.gen';

import {
	guideIndex,
	lastDay,
	newRules,
	ruleChips,
	type RuleNames,
	shiftDay,
	withSurveyRule
} from './rules';

const guide = {
	question_sections: [
		{
			id: 's1',
			questions: [
				{
					id: 'gender',
					main_question: { en: '<p>Your gender?</p>' },
					survey_item: {
						type: 'radio',
						options: [
							{ id: 'f', text: { en: 'Female' } },
							{ id: 'm', text: { en: 'Male' } }
						]
					}
				}
			]
		}
	]
} as unknown as LocalizedInterviewGuide;

const index = guideIndex(guide, 'en');

const names: RuleNames = {
	question: (id) => index.byId.get(id) ?? null,
	version: (no) => (no === 2 ? 'v1.1.0' : `#${no}`),
	day: (iso) => iso.slice(0, 10)
};

describe('guideIndex', () => {
	it('finds a question by its place and by its id, without markup', () => {
		expect(index.byPlace.get('0,0')?.title).toBe('Your gender?');
		expect(index.byId.get('gender')?.optionIds).toEqual(['f', 'm']);
	});
});

describe('ruleChips', () => {
	it('names only the rules that narrow, besides the type', () => {
		expect(ruleChips(newRules(), names)).toEqual([{ label: 'Type', value: 'Distributed' }]);
	});

	it('names versions as the breakdown does', () => {
		const [, version] = ruleChips({ ...newRules(), versions: [2, 3, null] }, names);
		expect(version).toEqual({ label: 'Guide version', value: 'v1.1.0, #3 or Before versions' });
	});

	it('names a survey rule’s answers, and marks one the guide no longer offers', () => {
		const rules = {
			...newRules(),
			survey: [{ question_id: 'gender', option_ids: ['f', 'gone'], texts: ['Other'] }]
		};
		const [, survey] = ruleChips(rules, names);
		expect(survey.label).toBe('Your gender?');
		expect(survey.value).toBe('Female, an option no longer offered or “Other”');
		expect(survey.stale).toBe(true);
	});
});

describe('the end of a date range', () => {
	it('is stored as the next day’s start and shown as the day itself', () => {
		expect(shiftDay('2026-02-28', 1)).toBe('2026-03-01');
		expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
		expect(lastDay('2026-03-01T00:00:00')).toBe('2026-02-28');
		const [, started] = ruleChips(
			{ ...newRules(), created_from: '2026-01-01T00:00:00', created_before: '2026-03-01T00:00:00' },
			names
		);
		expect(started).toEqual({ label: 'Started', value: '2026-01-01 – 2026-02-28' });
	});
});

describe('withSurveyRule', () => {
	it('drops a rule left with nothing chosen', () => {
		const rules = withSurveyRule([], 'gender', { option_ids: ['f'], texts: [] });
		expect(withSurveyRule(rules, 'gender', { option_ids: [], texts: [] })).toEqual([]);
	});
});
