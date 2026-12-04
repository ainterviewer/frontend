import { afterEach, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';

import CloneProjectModal from './CloneProjectModal.svelte';

afterEach(() => vi.restoreAllMocks());

function openDialog(versionId?: string) {
	const onClose = vi.fn();
	const onCloned = vi.fn();
	render(CloneProjectModal, {
		projectId: 'original',
		sourceTitle: 'Pilot',
		versionId,
		onClose,
		onCloned
	});
	return { onClose, onCloned };
}

test('cancelling the suggested title creates no project', async () => {
	const clone = vi.spyOn(globalThis, 'fetch');
	const { onClose, onCloned } = openDialog();
	await expect.element(page.getByLabelText('New project title')).toHaveValue('Pilot (Copy)');
	await page.getByRole('button', { name: 'Cancel' }).click();
	expect(onClose).toHaveBeenCalledOnce();
	expect(onCloned).not.toHaveBeenCalled();
	expect(clone).not.toHaveBeenCalled();
});

test.each([undefined, 'snapshot'])(
	'creates a named copy from %s after a title conflict',
	async (versionId) => {
		const requests: Request[] = [];
		const created = { id: 'copy', title: 'Field study' };
		vi.spyOn(globalThis, 'fetch').mockImplementation(async (request) => {
			requests.push(request as Request);
			return requests.length === 1
				? Response.json({ detail: 'Title taken' }, { status: 409 })
				: Response.json(created);
		});
		const { onClose, onCloned } = openDialog(versionId);
		const title = page.getByLabelText('New project title');
		const submit = page.getByRole('button', { name: 'Create copy' });
		await title.fill('   ');
		await expect.element(submit).toBeDisabled();
		await title.fill('Pilot');
		await submit.click();
		await expect.element(page.getByRole('alert')).toBeVisible();
		await expect.element(submit).toBeDisabled();
		expect(onClose).not.toHaveBeenCalled();
		await title.fill('  Field study  ');
		await submit.click();
		await expect.poll(() => onCloned.mock.calls).toEqual([[created]]);
		expect(onClose).toHaveBeenCalledOnce();
		expect(requests).toHaveLength(2);
		expect(new URL(requests[1].url).pathname).toBe('/api/projects/original/clone');
		expect(await requests[1].json()).toEqual({
			title: 'Field study',
			...(versionId && { version_id: versionId })
		});
	}
);
