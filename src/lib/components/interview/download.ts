import { Projects as Api } from '$lib/api';
import type { ExportMessagesRequest, ExportSurveyResponsesRequest } from '$lib/api/types.gen';
import { toastApiError } from '$lib/utils/toast';

export type ExportFormat = NonNullable<ExportMessagesRequest['format']>;

/** The survey table is a table only: there is no transcript of it to read. */
export type SurveyExportFormat = NonNullable<ExportSurveyResponsesRequest['format']>;

/** Which interviews to export: ticked ids, or everything matching the filters. */
export type InterviewSelection = Pick<ExportMessagesRequest, 'interview_ids' | 'filters'>;

/**
 * Export interviews and hand the file to the browser.
 *
 * The server names the file (after the participant for a single interview),
 * so it is read off Content-Disposition rather than made up here. Times in a
 * transcript are shown in the browser's own time zone.
 */
export async function downloadInterviews(
	projectId: string,
	selection: InterviewSelection,
	format: ExportFormat,
	archive = false
): Promise<boolean> {
	const result = await Api.exportMessages({
		path: { project_id: projectId },
		body: { ...selection, format, archive, timezone: browserTimezone() },
		parseAs: 'blob'
	});
	return saveExport(result, `interviews.${archive ? 'zip' : format}`);
}

/**
 * Export the selected interviews' survey answers as one table -- a row per
 * interview, a column per survey item -- and hand it to the browser.
 */
export async function downloadSurveyResponses(
	projectId: string,
	selection: InterviewSelection,
	format: SurveyExportFormat
): Promise<boolean> {
	const result = await Api.exportSurveyResponses({
		path: { project_id: projectId },
		body: { ...selection, format, timezone: browserTimezone() },
		parseAs: 'blob'
	});
	return saveExport(result, `survey-responses.${format}`);
}

function browserTimezone() {
	return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

async function saveExport(
	{ data, error, response }: { data?: unknown; error?: unknown; response?: Response },
	fallbackName: string
): Promise<boolean> {
	if (error || !(data instanceof Blob)) {
		toastApiError(error, 'Failed to download');
		return false;
	}

	const disposition = response?.headers.get('content-disposition') ?? '';
	const filename = /filename="([^"]+)"/.exec(disposition)?.[1] ?? fallbackName;

	const url = URL.createObjectURL(data);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
	URL.revokeObjectURL(url);
	return true;
}
