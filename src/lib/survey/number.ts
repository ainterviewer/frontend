/**
 * A number item's step. Mirrors the library's `_on_step`: a value is on step
 * when it is a whole number of steps from the item's min, or from 0 without
 * one. A step of 0 or less is no step, as the library reads it.
 */

type Steps = { min?: number | null; max?: number | null; step?: number | null };

/** The step the item holds the answer to, if any. */
export function numberStep(step: number | null | undefined): number | null {
	return step != null && step > 0 ? step : null;
}

// Rounds off float error, so 0.1 * 3 is shown as 0.3.
const tidy = (value: number) => Number(value.toPrecision(12));

/**
 * The allowed values either side of `value`, within the item's bounds; empty
 * when `value` is on step or the item has none.
 */
export function nearestOnStep(value: number, { min, max, step }: Steps): number[] {
	const by = numberStep(step);
	if (by === null) return [];
	const base = min ?? 0;
	const steps = (value - base) / by;
	// Allow for float imprecision, e.g. 0.3 / 0.1.
	if (Math.abs(Math.round(steps) - steps) <= 1e-9) return [];
	return [Math.floor(steps), Math.ceil(steps)]
		.map((n) => tidy(base + n * by))
		.filter((v) => (min == null || v >= min) && (max == null || v <= max));
}
