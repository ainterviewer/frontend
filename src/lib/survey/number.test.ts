import { describe, expect, it } from 'vitest';

import { nearestOnStep, numberStep } from './number';

describe('numberStep', () => {
	it('keeps a positive step and drops one that moves nowhere', () => {
		expect(numberStep(5)).toBe(5);
		expect(numberStep(0)).toBeNull();
		expect(numberStep(-1)).toBeNull();
		expect(numberStep(null)).toBeNull();
	});
});

describe('nearestOnStep', () => {
	it('has nothing to offer for a value on step', () => {
		expect(nearestOnStep(15, { min: 0, step: 5 })).toEqual([]);
		expect(nearestOnStep(0.3, { step: 0.1 })).toEqual([]);
	});

	it('has nothing to offer without a step', () => {
		expect(nearestOnStep(3.7, { step: null })).toEqual([]);
		expect(nearestOnStep(3.7, { step: 0 })).toEqual([]);
	});

	it('offers the allowed values either side, counting from the min', () => {
		expect(nearestOnStep(12, { min: 0, step: 5 })).toEqual([10, 15]);
		expect(nearestOnStep(5, { min: 3, step: 5 })).toEqual([3, 8]);
	});

	it('counts from 0 without a min', () => {
		expect(nearestOnStep(-3, { step: 5 })).toEqual([-5, 0]);
	});

	it('rounds off float error', () => {
		expect(nearestOnStep(0.25, { step: 0.1 })).toEqual([0.2, 0.3]);
	});

	it('offers no value past the max', () => {
		expect(nearestOnStep(12, { min: 0, max: 12, step: 5 })).toEqual([10]);
	});
});
