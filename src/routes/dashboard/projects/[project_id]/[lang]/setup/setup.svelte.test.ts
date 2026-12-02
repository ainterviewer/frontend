import { expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';

import Setup from './+page.svelte';
import type { PageData } from './$types';

vi.mock('$app/state', () => ({
	page: { params: { project_id: 'first', lang: 'EN' }, data: { user: null } }
}));

function settings(withConsent: boolean, name: string, delay: number): PageData {
	return {
		config: { with_consent: withConsent },
		configRevision: null,
		external_params: [{ name, type: 'str', required: false }],
		redirects: { complete: `https://${name}.example.com`, delay_seconds: delay },
		experiment_only: false,
		consent: null,
		welcome: null,
		guide: null
	} as PageData;
}

test('switching project data refreshes the open advanced settings', async () => {
	const view = await render(Setup, { data: settings(true, 'first', 5) });
	await page.getByRole('button', { name: 'Advanced Settings' }).click();
	await expect.element(page.getByLabelText('Ask for consent')).toBeChecked();
	await expect.element(page.getByLabelText('Name *')).toHaveValue('first');

	// SvelteKit reuses the page component when only route parameters change.
	await view.rerender({ data: settings(false, 'second', 12) });
	await expect.element(page.getByLabelText('Ask for consent')).not.toBeChecked();
	await expect.element(page.getByLabelText('Name *')).toHaveValue('second');
	await expect.element(page.getByLabelText('Completed')).toHaveValue('https://second.example.com');
	await expect.element(page.getByLabelText('Delay (seconds)')).toHaveValue(12);
});
