import { describe, expect, it } from 'vitest';

import {
	clusterQuery,
	coverageLabel,
	defaultClusterSettings,
	defaultCoverage,
	defaultFilters,
	describeError,
	filterQuery,
	hasQuestion,
	isDefaultClusterSettings,
	isDefaultCoverage,
	joinApplies,
	keywordProblemOf,
	offDefaultCount,
	sameQuestions,
	setSurveyRange,
	surveyValueToken,
	toggleQuestion,
	toggleSection,
	toggleSurveyValue,
	unitQuery
} from './explore';

/** The analysis sample every request is counted over. */
const SAMPLE = 'sample-1';

describe('toggleQuestion', () => {
	it('adds a question that was not selected', () => {
		expect(toggleQuestion([], 1, 2)).toEqual([[1, 2]]);
	});

	it('removes one that was', () => {
		expect(
			toggleQuestion(
				[
					[0, 0],
					[1, 2]
				],
				1,
				2
			)
		).toEqual([[0, 0]]);
	});

	it('keeps the selection in guide order, not click order', () => {
		// The chips under the picker read down the guide, so a question picked
		// last does not appear first.
		let selected = toggleQuestion([], 2, 0);
		selected = toggleQuestion(selected, 0, 1);
		selected = toggleQuestion(selected, 0, 0);

		expect(selected).toEqual([
			[0, 0],
			[0, 1],
			[2, 0]
		]);
	});
});

describe('toggleSection', () => {
	it('selects every question the section has', () => {
		expect(toggleSection([], 1, 3)).toEqual([
			[1, 0],
			[1, 1],
			[1, 2]
		]);
	});

	it('clears the section once all of it is selected', () => {
		const whole = toggleSection([], 1, 3);

		expect(toggleSection(whole, 1, 3)).toEqual([]);
	});

	it('completes a partly selected section rather than duplicating it', () => {
		const partial: [number, number][] = [[1, 1]];

		expect(toggleSection(partial, 1, 3)).toEqual([
			[1, 0],
			[1, 1],
			[1, 2]
		]);
	});

	it('leaves other sections alone when clearing one', () => {
		const selected: [number, number][] = [
			[0, 0],
			[1, 0],
			[1, 1]
		];

		expect(toggleSection(selected, 1, 2)).toEqual([[0, 0]]);
	});
});

describe('hasQuestion', () => {
	it('matches on both coordinates, not either', () => {
		const selected: [number, number][] = [[1, 2]];

		expect(hasQuestion(selected, 1, 2)).toBe(true);
		expect(hasQuestion(selected, 2, 1)).toBe(false);
	});
});

describe('sameQuestions', () => {
	it('ignores order', () => {
		expect(
			sameQuestions(
				[
					[0, 1],
					[1, 0]
				],
				[
					[1, 0],
					[0, 1]
				]
			)
		).toBe(true);
	});

	it('separates different selections of the same size', () => {
		expect(sameQuestions([[0, 1]], [[1, 0]])).toBe(false);
	});
});

describe('filterQuery', () => {
	it('always names the sample, which every filter narrows within', () => {
		expect(filterQuery(defaultFilters(), SAMPLE).sample_id).toBe(SAMPLE);
	});

	it('leaves the parameter off entirely when nothing is selected', () => {
		// The API reads a missing `question` as "every one"; sending an empty
		// list would be a request for none.
		expect('question' in filterQuery(defaultFilters(), SAMPLE)).toBe(false);
	});

	it('writes the pairs the API parses, zero-based', () => {
		const query = filterQuery(
			{
				...defaultFilters(),
				questions: [
					[0, 2],
					[1, 0]
				]
			},
			SAMPLE
		);

		expect(query.question).toEqual(['0,2', '1,0']);
	});
});

describe('filterQuery keyword', () => {
	it('is left off entirely when blank', () => {
		// Sending `keyword=''` would be a request for chunks containing nothing.
		expect('keyword' in filterQuery(defaultFilters(), SAMPLE)).toBe(false);
	});

	it('is trimmed', () => {
		const query = filterQuery({ ...defaultFilters(), keyword: '  funding  ' }, SAMPLE);

		expect(query.keyword).toBe('funding');
	});

	it('carries the operators through untouched', () => {
		// The backend parses the query, so the client sends what was typed
		// rather than anything it has taken apart.
		const query = filterQuery({ ...defaultFilters(), keyword: '(hund OR kat) -fisk' }, SAMPLE);

		expect(query.keyword).toBe('(hund OR kat) -fisk');
	});

	it('counts as off-default and defeats the preloaded response', () => {
		const settings = defaultClusterSettings();
		settings.filters.keyword = 'funding';

		expect(offDefaultCount(settings, false)).toBe(1);
		expect(isDefaultClusterSettings(settings)).toBe(false);
	});
});

describe('offDefaultCount in the list', () => {
	it('does not count controls the list does not show', () => {
		// A badge promising settings to find is worse than no badge when the
		// layout and clustering groups are not on screen to find them in.
		const settings = defaultClusterSettings();
		settings.projection = 'pca';
		settings.min_cluster_size = 99;

		expect(offDefaultCount(settings, false, false)).toBe(2);
		expect(offDefaultCount(settings, false, true)).toBe(0);
	});

	it('still counts the corpus filters, which the list does show', () => {
		const settings = defaultClusterSettings();
		settings.filters.keyword = 'funding';
		settings.filters.questions = [[0, 0]];

		expect(offDefaultCount(settings, false, true)).toBe(2);
	});
});

describe('settings comparison', () => {
	it('counts a question filter as off-default', () => {
		const settings = defaultClusterSettings();
		settings.filters.questions = [[0, 0]];

		expect(offDefaultCount(settings, false)).toBe(1);
	});

	it('stops the preloaded response answering a filtered request', () => {
		const settings = defaultClusterSettings();
		settings.filters.questions = [[0, 0]];

		expect(isDefaultClusterSettings(settings)).toBe(false);
	});
});

describe('the survey cohort filter', () => {
	it('adds a chosen value under its coordinate', () => {
		expect(toggleSurveyValue({}, '0,2', 'option:1')).toEqual({ '0,2': ['option:1'] });
	});

	it('drops the item once its last value is unchosen', () => {
		// Not left behind as an empty list: an item filtering on no values is
		// not a filter, and the key would make "a survey filter is applied"
		// true forever after the first click.
		expect(toggleSurveyValue({ '0,2': ['option:1'] }, '0,2', 'option:1')).toEqual({});
	});

	it('names an option by position and a write-in by its text', () => {
		expect(surveyValueToken(1, 'Male')).toBe('option:1');
		expect(surveyValueToken(null, 'genderqueer')).toBe('text:genderqueer');
	});

	it('clears a range whose ends are both empty', () => {
		// Both ends open is every answer, which is what no filter looks like.
		expect(setSurveyRange({ '0,3': ['25', '34'] }, '0,3', '', '')).toEqual({});
	});

	it('keeps a range with one end open', () => {
		expect(setSurveyRange({}, '0,3', '25', '')).toEqual({ '0,3': ['25', ''] });
	});

	it('sends one parameter per value, each carrying its coordinate', () => {
		const query = filterQuery(
			{
				...defaultFilters(),
				survey: { '0,2': ['option:1', 'option:2'], '1,0': ['text:kayaking'] },
				survey_ranges: { '0,3': ['25', '34'] }
			},
			SAMPLE
		);

		expect(query.survey).toEqual(['0,2=option:1', '0,2=option:2', '1,0=text:kayaking']);
		expect(query.survey_range).toEqual(['0,3=25..34']);
	});

	it('sends nothing at all when nothing is chosen', () => {
		const query = filterQuery(defaultFilters(), SAMPLE);

		expect('survey' in query).toBe(false);
		expect('survey_range' in query).toBe(false);
	});

	it('counts as one setting off default, however many items are chosen', () => {
		// The badge counts controls the reader has moved, and this is one
		// control to open.
		const settings = defaultClusterSettings();
		const before = offDefaultCount(settings, false);
		const filtered = {
			...settings,
			filters: {
				...settings.filters,
				survey: { '0,2': ['option:1'] },
				survey_ranges: { '0,3': ['25', ''] } as Record<string, [string, string]>
			}
		};

		expect(offDefaultCount(filtered, false)).toBe(before + 1);
	});

	it('is not what the preloaded cluster response answers', () => {
		const settings = defaultClusterSettings();

		expect(
			isDefaultClusterSettings({
				...settings,
				filters: { ...settings.filters, survey: { '0,2': ['option:1'] } }
			})
		).toBe(false);
	});
});

/**
 * The half of the keyword grammar only the server can check.
 *
 * The body shape is the one `_checked_keyword` produces and
 * `backend/tests/test_search_filters.py::TestCodeReferences` pins, down to the
 * position. These exist because the message used to be thrown away: an error read
 * "The search could not be run as entered", which tells a reader whose codebook
 * holds two codes of one name nothing they can act on.
 */
describe('keywordProblemOf', () => {
	const problem = {
		detail: 'No code in this project is called “tress”.',
		code: 'invalid_keyword_query',
		position: 0
	};

	it('reads the message and position the server sent', () => {
		expect(keywordProblemOf(problem)).toEqual({
			message: 'No code in this project is called “tress”.',
			position: 0
		});
	});

	it('keeps a position further into the query', () => {
		expect(keywordProblemOf({ ...problem, position: 9 })?.position).toBe(9);
	});

	it('accepts a problem with no position', () => {
		expect(keywordProblemOf({ ...problem, position: null })?.position).toBeNull();
	});

	it.each([
		['null', null],
		['a string body', 'Internal Server Error'],
		['a body with no detail', { message: 'nope' }],
		['a validation error from FastAPI itself', { detail: [{ loc: ['query', 'kind'] }] }],
		['an error with another code', { detail: 'x', code: 'invalid_coding' }],
		['an error with no code', { detail: 'x', code: null }],
		['the old nested shape', { detail: { error: 'invalid_keyword_query', message: 'x' } }]
	])('returns null for %s', (_label, body) => {
		expect(keywordProblemOf(body)).toBeNull();
	});
});

describe('describeError', () => {
	it('repeats a 400 the server explained', () => {
		const body = {
			detail: '2 codes are called “New code”.',
			code: 'invalid_keyword_query',
			position: 0
		};
		expect(describeError(400, 'fallback', body)).toBe('2 codes are called “New code”.');
	});

	it('falls back on a 422, which has no sentence for a reader', () => {
		expect(describeError(422, 'fallback', { detail: [] })).toBe(
			'The search could not be run as entered.'
		);
	});

	it('is unchanged for every other status', () => {
		expect(describeError(503, 'fallback')).toContain('embedding server');
		expect(describeError(404, 'fallback')).toBe('Not found.');
		expect(describeError(500, 'fallback')).toBe('fallback');
	});
});

/**
 * The two coder axes and the operator that joins them.
 *
 * A complete 2x2: `and` names the quadrants, `or` names their complements.
 * The two complements worth having are the reason the operator exists, since
 * neither is a conjunction of anything.
 */
describe('coverage axes', () => {
	it('names each quadrant', () => {
		expect(coverageLabel({ mine: 'none', others: 'any', join: 'and' })?.label).toBe('To review');
		expect(coverageLabel({ mine: 'any', others: 'any', join: 'and' })?.label).toBe('Coded by both');
		expect(coverageLabel({ mine: 'any', others: 'none', join: 'and' })?.label).toBe('Only me');
		expect(coverageLabel({ mine: 'none', others: 'none', join: 'and' })?.label).toBe(
			'Read by nobody'
		);
	});

	it('names the two complements the operator exists for', () => {
		// Neither is a conjunction of anything, which is why a grid alone could
		// not ask for them.
		expect(coverageLabel({ mine: 'any', others: 'any', join: 'or' })?.label).toBe(
			'Coded by anyone'
		);
		expect(coverageLabel({ mine: 'none', others: 'none', join: 'or' })?.label).toBe(
			'Not coded by both'
		);
	});

	it('keeps a one-axis name whichever way the operator is set', () => {
		// `or` over one condition is that condition, so the question has not
		// changed and neither should what it is called.
		for (const join of ['and', 'or'] as const) {
			expect(coverageLabel({ mine: 'any', others: null, join })?.label).toBe('Coded by me');
		}
	});

	it('knows when the operator is deciding something', () => {
		expect(joinApplies({ mine: 'any', others: 'any', join: 'or' })).toBe(true);
		expect(joinApplies({ mine: 'any', others: null, join: 'or' })).toBe(false);
		expect(joinApplies(defaultCoverage())).toBe(false);
	});

	it('does not count the operator as a filter on its own', () => {
		// With nothing to join it asks nothing, so a panel showing OR and two
		// untouched rows is a panel narrowing nothing.
		expect(isDefaultCoverage({ mine: null, others: null, join: 'or' })).toBe(true);
	});
});

describe('the main-question unit', () => {
	it('is the turn vectors narrowed to main answers', () => {
		expect(unitQuery('main_question')).toEqual({ kind: 'message', main_answers_only: true });
	});

	it('leaves the stored units as they are', () => {
		expect(unitQuery('message')).toEqual({ kind: 'message' });
		expect(unitQuery('qa_pair')).toEqual({ kind: 'qa_pair' });
	});

	it('reaches the map request too', () => {
		const query = clusterQuery({ ...defaultClusterSettings(), kind: 'main_question' }, SAMPLE);
		expect(query.kind).toBe('message');
		expect(query.main_answers_only).toBe(true);
	});
});
