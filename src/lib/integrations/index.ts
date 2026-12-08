/**
 * A folder's partner integrations, as the dashboard shows them: API keys to
 * the partner API and webhooks. The API decides who may manage them (folder
 * admins with the `partner_api` preview); these helpers only keep the UI
 * from offering what it would refuse.
 */
import type {
	ApiScope,
	DeliveryStatus,
	PreviewFeature,
	WebhookEndpointPublic,
	WebhookEvent
} from '$lib/api/types.gen';
import { hasPreview } from '$lib/preview';

export const EVENTS: { value: WebhookEvent; label: string; help: string }[] = [
	{
		value: 'interview.started',
		label: 'Started',
		help: 'A respondent opened the interview for the first time.'
	},
	{
		value: 'interview.completed',
		label: 'Completed',
		help: 'The interview ended: finished, screened out by the guide, or stopped by the safety check.'
	},
	{
		value: 'interview.abandoned',
		label: 'Abandoned',
		help: 'A started interview has been left untouched for a day without completing.'
	}
];

export const SCOPES: { value: ApiScope; label: string; help: string }[] = [
	{
		value: 'interviews:read',
		label: 'Interviews',
		help: 'Status, timings and link parameters of each interview. Not what was said.'
	},
	{
		value: 'transcripts:read',
		label: 'Transcripts',
		help: 'What respondents said, turn by turn.'
	}
];

export const DELIVERY_STATUS: Record<DeliveryStatus, { label: string; class: string }> = {
	pending: { label: 'Queued', class: 'bg-gray-100 text-gray-700' },
	in_flight: { label: 'Sending', class: 'bg-blue-100 text-blue-700' },
	succeeded: { label: 'Delivered', class: 'bg-green-100 text-green-700' },
	failed: { label: 'Failed', class: 'bg-red-100 text-red-700' }
};

export function eventLabel(event: WebhookEvent): string {
	return EVENTS.find((e) => e.value === event)?.label ?? event;
}

export function scopeLabel(scope: ApiScope): string {
	return SCOPES.find((s) => s.value === scope)?.label ?? scope;
}

/** The signed-in user, as far as these checks need it. */
type Reader = { scope?: string | null; preview_features?: PreviewFeature[] } | null | undefined;

/**
 * Whether the reader may manage the integrations of a folder they hold
 * `role` in: its admins, platform admins, with the preview either way.
 */
export function canManageIntegrations(reader: Reader, role: string | null | undefined): boolean {
	if (!reader || !hasPreview(reader, 'partner_api')) return false;
	return reader.scope === 'admin' || role === 'admin';
}

/**
 * How a webhook relates to one project: made for it alone (managed on its
 * page), for the whole folder, or for several projects including it (both
 * managed in the folder's Integrations dialog), or not about it at all.
 */
export type WebhookReach = 'project' | 'folder' | 'shared' | 'elsewhere';

export function webhookReach(endpoint: WebhookEndpointPublic, projectId: string): WebhookReach {
	const ids = endpoint.project_ids;
	if (ids == null) return 'folder';
	if (!ids.includes(projectId)) return 'elsewhere';
	return ids.length === 1 ? 'project' : 'shared';
}
