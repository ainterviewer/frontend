/**
 * Which pages another site may show in a frame.
 *
 * Without a policy any site can frame any page, and a dashboard page framed
 * under a decoy can be clicked through by a signed-in user who cannot see
 * it (clickjacking). So framing is refused everywhere except the respondent's
 * interview pages, which researchers embed in their own surveys.
 */

/** The respondent's pages: the interview, its resume link and its redirect. */
export function mayBeFramed(pathname: string): boolean {
	return pathname === '/interview' || pathname.startsWith('/interview/');
}

/** Refuse framing on `response` unless its page may be framed. */
export function applyFramingPolicy(pathname: string, response: Response): Response {
	if (mayBeFramed(pathname)) return response;
	response.headers.set('Content-Security-Policy', "frame-ancestors 'none'");
	// For browsers that predate frame-ancestors.
	response.headers.set('X-Frame-Options', 'DENY');
	return response;
}
