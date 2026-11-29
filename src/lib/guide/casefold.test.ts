import { expect, it } from 'vitest';

import { normalizeMatch } from './casefold';

// Expected values captured from the backend Python runtime's strip().casefold().
it.each([
	['Stra\u00dfe', 'strasse'],
	['STRASSE', 'strasse'],
	['\u039f\u03a3', '\u03bf\u03c3'],
	['\u03bf\u03c2', '\u03bf\u03c3'],
	['\ufb03', 'ffi'],
	['FFI', 'ffi'],
	['\u13a0', '\u13a0'],
	['\uab70', '\u13a0'],
	['\u0130', 'i\u0307'],
	['\u0131', '\u0131'],
	['A|B', 'a|b'],
	['\ufeffyes', '\ufeffyes'],
	['\u0085Yes\u001c', 'yes']
])('matches Python normalization of %j', (value, expected) => {
	expect(normalizeMatch(value)).toBe(expected);
});
