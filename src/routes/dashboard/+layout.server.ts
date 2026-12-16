import { error, redirect } from '@sveltejs/kit';

import { Auth, Default, Me, Projects } from '$lib/api';
import { RELEASES_SHOWN } from '$lib/dashboardLive.svelte';
import { clearAuthCookies } from '$lib/server/auth';
import { loginUrl, parseProjectRoute } from '$lib/utils/urls';

import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ cookies, url }) => {
	// Nothing here is polled by invalidating this load: a change to its data
	// re-runs every effect that reads `data` in every page beneath it. The badge
	// counts and releases are refreshed by fetches of their own (see
	// +layout.svelte and `DashboardLive`).

	// Releases ride along with the version call so the "What's new" dot can be
	// rendered without a second round trip — and so it keys off the newest
	// release that has something to announce rather than the deployed version,
	// which may not have been written up yet, or may have nothing to write up.
	// Authenticated (see `currentAccessToken`), which matters: highlights about
	// preview features are only served to users who have them.
	const { projectId } = parseProjectRoute(url.pathname);

	const [
		response,
		platformVer,
		releases,
		notificationsResponse,
		instanceResponse,
		projectResponse,
		permissionsResponse
	] = await Promise.all([
		Auth.me(),
		Default.version(),
		Default.releases({ query: { limit: RELEASES_SHOWN } }),
		// Badge counts for the account menu. In this fan-out rather than a
		// client fetch so the dot is right on the first paint.
		Me.getNotifications(),
		// This deployment's contact address and docs, for the demo notice, the
		// docs link and the "What's new" footer.
		Default.getInstance(),
		projectId
			? Projects.getProject({
					path: { project_id: projectId }
				})
			: null,
		// What this user may do in the project, so the UI can leave out actions
		// the API would refuse — moderating other people's comments, above all.
		projectId
			? Projects.getProjectPermissions({
					path: { project_id: projectId }
				})
			: null
	]);

	if (response.error) {
		if (!response.response) {
			throw error(503, 'Backend unavailable');
		}
		if (response.response?.status && response.response.status >= 500) {
			throw error(503, 'Backend unavailable');
		}
		clearAuthCookies(cookies);
		throw redirect(303, loginUrl(url));
	}

	const me = response.data;
	if (!me) {
		throw error(503, 'Backend unavailable');
	}

	let project = null;
	if (projectResponse?.error) {
		console.error('Failed to load project:', projectResponse.error);
	} else if (projectResponse?.data) {
		project = projectResponse.data;
	}

	// Absent permissions mean the least rights, never the most: a failed call
	// must not hand somebody moderation buttons.
	let permissions = null;
	if (permissionsResponse?.error) {
		console.error('Failed to load project permissions:', permissionsResponse.error);
	} else if (permissionsResponse?.data) {
		permissions = permissionsResponse.data;
	}

	// A failed count is no badge, never a stale or invented one: the menu row
	// simply does not appear, which is the same as having nothing waiting.
	if (notificationsResponse.error) {
		console.error('Failed to load notifications:', notificationsResponse.error);
	}

	return {
		user: me,
		project,
		permissions,
		platformVersion: platformVer.data,
		releases: releases.data ?? [],
		notifications: notificationsResponse.data ?? null,
		// Null on failure; the links and contact that need it are left out.
		instance: instanceResponse.data ?? null
	};
};
