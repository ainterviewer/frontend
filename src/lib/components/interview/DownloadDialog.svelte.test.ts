import '/src/app.css';

import { beforeEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';

import DownloadDialog from './DownloadDialog.svelte';

async function dialog({ survey = true, count = 3 } = {}) {
	const onDownload = vi.fn(async () => true);
	const onDownloadSurvey = vi.fn(async () => true);
	await render(DownloadDialog, {
		open: true,
		count,
		onDownload,
		...(survey ? { onDownloadSurvey } : {})
	});
	return { onDownload, onDownloadSurvey };
}

const download = () => userEvent.click(page.getByRole('button', { name: 'Download' }));

describe('download dialog', () => {
	// The dialog remembers the last choice, and one test's must not be the next one's.
	beforeEach(() => localStorage.clear());

	test('offers only messages without a survey download', async () => {
		await dialog({ survey: false });
		await expect.element(page.getByRole('radio', { name: 'PDF' })).toBeVisible();
		expect(page.getByRole('radio', { name: 'Survey answers' }).elements()).toHaveLength(0);
	});

	test('a survey table comes as CSV or Excel, in one file', async () => {
		await dialog();
		await userEvent.click(page.getByRole('radio', { name: 'Survey answers' }));

		await expect.element(page.getByRole('radio', { name: /CSV/ })).toBeVisible();
		await expect.element(page.getByRole('radio', { name: /Excel/ })).toBeVisible();
		expect(page.getByRole('radio', { name: /PDF/ }).elements()).toHaveLength(0);
		expect(page.getByRole('radio', { name: /ZIP/ }).elements()).toHaveLength(0);
		await expect
			.element(page.getByText('One Excel file, a row for each of the 3 interviews'))
			.toBeVisible();
	});

	test('downloads the survey table in the chosen format', async () => {
		const { onDownload, onDownloadSurvey } = await dialog();
		await userEvent.click(page.getByRole('radio', { name: 'Survey answers' }));
		await userEvent.click(page.getByRole('radio', { name: /CSV/ }));
		await download();

		await expect.poll(() => onDownloadSurvey.mock.calls).toEqual([['csv']]);
		expect(onDownload).not.toHaveBeenCalled();
	});

	test('a transcript format chosen for messages becomes Excel for the survey table', async () => {
		const { onDownloadSurvey } = await dialog();
		await userEvent.click(page.getByRole('radio', { name: /PDF/ }));
		await userEvent.click(page.getByRole('radio', { name: 'Survey answers' }));
		await download();

		await expect.poll(() => onDownloadSurvey.mock.calls).toEqual([['xlsx']]);
	});

	test('a survey choice remembered elsewhere downloads messages where none is offered', async () => {
		localStorage.setItem(
			'interviewDownload',
			JSON.stringify({ contents: 'survey', format: 'csv', archive: false })
		);
		const { onDownload } = await dialog({ survey: false });
		await download();

		await expect.poll(() => onDownload.mock.calls).toEqual([['csv', false]]);
	});
});
