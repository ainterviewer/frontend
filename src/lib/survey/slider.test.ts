import { describe, expect, it } from 'vitest';

import { MAX_SLIDER_TICKS, sliderStep, sliderTicks } from './slider';

describe('sliderStep', () => {
	it('keeps a positive step', () => {
		expect(sliderStep(0.5)).toBe(0.5);
	});

	it('moves by 1 without a step, or with one that moves nowhere', () => {
		expect(sliderStep(null)).toBe(1);
		expect(sliderStep(undefined)).toBe(1);
		expect(sliderStep(0)).toBe(1);
		expect(sliderStep(-2)).toBe(1);
	});
});

describe('sliderTicks', () => {
	it('marks every step from min to max', () => {
		expect(sliderTicks(0, 10, 2)).toEqual([0, 2, 4, 6, 8, 10]);
	});

	it('keeps the last tick of a range float error makes a hair short', () => {
		expect(sliderTicks(0, 1, 0.1)).toHaveLength(11);
	});

	it('stops at the last step inside the range', () => {
		expect(sliderTicks(0, 10, 3)).toEqual([0, 3, 6, 9]);
	});

	it('marks up to the most there is room for, and none past it', () => {
		expect(sliderTicks(1, MAX_SLIDER_TICKS, 1)).toHaveLength(MAX_SLIDER_TICKS);
		expect(sliderTicks(0, MAX_SLIDER_TICKS, 1)).toEqual([]);
	});

	it('returns at once for a range of billions of steps', () => {
		expect(sliderTicks(0, 1e12, 1)).toEqual([]);
	});

	it('marks nothing when max is below min', () => {
		expect(sliderTicks(10, 0, 1)).toEqual([]);
	});
});
