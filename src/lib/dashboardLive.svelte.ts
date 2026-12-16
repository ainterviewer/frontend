import { createContext } from 'svelte';

import type { PlatformRelease, UserNotifications } from '$lib/api';

/**
 * How many releases the "What's new" dialog lists. Shared by the dashboard
 * layout's load and its poll, so the two always ask for the same list.
 */
export const RELEASES_SHOWN = 10;

/**
 * The dashboard's data that changes while a page stays open, kept current by
 * the dashboard layout's poll.
 *
 * Held apart from `data` on purpose. A change to the dashboard layout's data
 * hands every page beneath it a new `data` object, and every effect reading
 * `data` re-runs on that: polling by invalidating the load reset the explore
 * list and dropped unsaved setup edits every five minutes. Values here change
 * only for the components that show them.
 *
 * Read-only for consumers: the layout owns the poll and the values, which
 * start from its load and go back to it on every navigation.
 */
export type DashboardLive = {
	/** Badge counts; null if they failed to load. */
	readonly notifications: UserNotifications | null;
	/** Newest first, for the "What's new" dot and dialog. */
	readonly releases: PlatformRelease[];
};

export const [getDashboardLive, setDashboardLive, hasDashboardLive] =
	createContext<DashboardLive>();
