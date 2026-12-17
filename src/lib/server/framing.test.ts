import { describe, expect, it } from 'vitest';

import { applyFramingPolicy, mayBeFramed } from './framing';

describe('framing', () => {
	it.each(['/interview', '/interview/resume/abc', '/interview/redirect'])(
		'lets other sites frame the respondent page %s',
		(path) => {
			expect(mayBeFramed(path)).toBe(true);
			const response = applyFramingPolicy(path, new Response('ok'));
			expect(response.headers.get('Content-Security-Policy')).toBeNull();
			expect(response.headers.get('X-Frame-Options')).toBeNull();
		}
	);

	it.each(['/', '/dashboard', '/dashboard/projects/1', '/login', '/interviews', '/docs'])(
		'refuses framing of %s',
		(path) => {
			expect(mayBeFramed(path)).toBe(false);
			const response = applyFramingPolicy(path, new Response('ok'));
			expect(response.headers.get('Content-Security-Policy')).toBe("frame-ancestors 'none'");
			expect(response.headers.get('X-Frame-Options')).toBe('DENY');
		}
	);
});
