/**
 * A ranking item's answer: a JSON array of the ranked options' texts, first
 * choice first. Mirrors the library's `RankingItem.encode_answer` /
 * `parse_answer` / `describe_answer`, which the server reads it back with.
 */

type Bounds = {
	min_entries?: number | null;
	max_entries?: number | null;
};

/**
 * How many options an answer ranks, `fewest` to `most`: the library's
 * `RankingItem.fewest` / `most`. Unset, the most is every option and the
 * fewest as many as the most; neither is ever more than there are options.
 */
export function rankingBounds(
	optionCount: number,
	{ min_entries, max_entries }: Bounds
): { fewest: number; most: number } {
	const most = max_entries == null ? optionCount : Math.min(max_entries, optionCount);
	return { fewest: min_entries == null ? most : Math.min(min_entries, most), most };
}

/** What a ranking asks for, in words: "all 4 options", "top 3 of 4 options", "1–3 of 4 options". */
export function describeRankingBounds(optionCount: number, bounds: Bounds): string {
	const { fewest, most } = rankingBounds(optionCount, bounds);
	const of = `of ${optionCount} ${optionCount === 1 ? 'option' : 'options'}`;
	if (fewest !== most) return `${fewest}–${most} ${of}`;
	return most === optionCount ? `all ${of.slice(3)}` : `top ${most} ${of}`;
}

/** The answer for the ranked options (positions in `options`), first choice first. */
export function encodeRankingAnswer(options: string[], ranked: number[]): string {
	return JSON.stringify(ranked.map((position) => options[position]));
}

/**
 * The ranked options of a stored answer as positions in `options`, first
 * choice first, leaving out any that is not (or no longer) an option or comes
 * again. Anything that is not such an answer reads as no ranking.
 */
export function parseRankingAnswer(answer: string, options: string[]): number[] {
	let data: unknown;
	try {
		data = JSON.parse(answer);
	} catch {
		return [];
	}
	if (!Array.isArray(data)) return [];
	const ranked: number[] = [];
	for (const option of data) {
		const position = typeof option === 'string' ? options.indexOf(option) : -1;
		if (position >= 0 && !ranked.includes(position)) ranked.push(position);
	}
	return ranked;
}

/** The answer as "1. option" lines; text that is not a ranking answer is returned as is. */
export function describeRankingAnswer(answer: string, options: string[]): string {
	const ranked = parseRankingAnswer(answer, options);
	return ranked.length
		? ranked.map((position, n) => `${n + 1}. ${options[position]}`).join('\n')
		: answer;
}

/**
 * The order the options are shown in, as positions in `options`: this
 * interview's drawn order where the item shuffles, else as authored.
 */
export function shownOrder(options: string[], optionOrder?: number[] | null): number[] {
	return optionOrder?.length === options.length
		? optionOrder
		: options.map((_, position) => position);
}

/** `order` with the entry at `from` moved to `to`. */
export function moveTo<T>(order: T[], from: number, to: number): T[] {
	if (from === to || to < 0 || to >= order.length) return order;
	const next = [...order];
	const [moved] = next.splice(from, 1);
	next.splice(to, 0, moved);
	return next;
}
