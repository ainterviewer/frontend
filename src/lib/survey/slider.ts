/**
 * A slider's step as the respondent's input moves by it. A step of zero or
 * less moves the value nowhere, and a guide can hold one: typing 0.5 passes
 * through 0. The library reads it as no step, and a slider without one moves
 * by 1, the range input's own default.
 */
export function sliderStep(step: number | null | undefined): number {
	return step != null && step > 0 ? step : 1;
}

/** The most ticks drawn under a slider: past this they run together. */
export const MAX_SLIDER_TICKS = 20;

/**
 * The values to mark under a slider, or none when there are more than
 * `MAX_SLIDER_TICKS`. Counted before they are listed: a wide range at a fine
 * step (a salary to the krone) would otherwise build millions of values, and
 * hang the page, only to draw none of them.
 */
export function sliderTicks(min: number, max: number, step: number): number[] {
	// The epsilon keeps a range that is a whole number of steps, give or take
	// float error (0 to 1 by 0.1), from losing its last tick.
	const count = Math.floor((max - min) / step + 1e-9) + 1;
	if (!(count >= 1 && count <= MAX_SLIDER_TICKS)) return [];
	return Array.from({ length: count }, (_, i) => min + i * step);
}
