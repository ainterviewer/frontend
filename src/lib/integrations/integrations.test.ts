import { describe, expect, it } from 'vitest';

import type { PreviewFeature, WebhookEndpointPublic } from '$lib/api/types.gen';

import { canManageIntegrations, webhookReach } from './index';

function endpoint(project_ids: string[] | null): WebhookEndpointPublic {
	return { project_ids } as WebhookEndpointPublic;
}

describe('webhookReach', () => {
	it('tells a project its own webhooks from the folder’s', () => {
		expect(webhookReach(endpoint(['p']), 'p')).toBe('project');
		expect(webhookReach(endpoint(null), 'p')).toBe('folder');
		expect(webhookReach(endpoint(['p', 'q']), 'p')).toBe('shared');
		expect(webhookReach(endpoint(['q']), 'p')).toBe('elsewhere');
	});
});

describe('canManageIntegrations', () => {
	const preview = { scope: 'user', preview_features: ['partner_api'] as PreviewFeature[] };

	it('is for folder admins with the preview', () => {
		expect(canManageIntegrations(preview, 'admin')).toBe(true);
		expect(canManageIntegrations(preview, 'editor')).toBe(false);
		expect(canManageIntegrations({ ...preview, preview_features: [] }, 'admin')).toBe(false);
		expect(canManageIntegrations(null, 'admin')).toBe(false);
	});

	it('lets platform admins in, with the preview', () => {
		expect(canManageIntegrations({ ...preview, scope: 'admin' }, null)).toBe(true);
		expect(canManageIntegrations({ scope: 'admin', preview_features: [] }, null)).toBe(false);
	});
});
