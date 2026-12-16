import { Samples } from '$lib/api';
import type { SamplePublic } from '$lib/api/types.gen';

/**
 * Which respondents the analysis views count over.
 *
 * A sample is defined once, on the Sample page, and every analysis view --
 * Explore, the codebook's counts, coding, the report -- takes it as the
 * population it describes, so two views never disagree about who was asked.
 * The views' own filters only narrow within it.
 *
 * The chosen sample rides in every analysis URL as `?sample=`, so a link
 * names the population it was read over. A link without one opens on the
 * sample last chosen in the project, and failing that on the project's
 * default ("All respondents"); the analysis layout writes the choice into the
 * URL, so a view always finds it there.
 */

/** The query parameter the chosen sample travels in. */
export const SAMPLE_PARAM = 'sample';

/** What `load` depends on, for invalidating once the samples change. */
export const SAMPLES_DEPENDENCY = 'app:analysis-samples';

function storageKey(projectId: string) {
	return `analysis-sample:${projectId}`;
}

/** The sample last chosen in this project, in this browser. */
export function rememberedSample(projectId: string): string | null {
	try {
		return localStorage.getItem(storageKey(projectId));
	} catch {
		// Storage can be switched off; the default is a fine fallback.
		return null;
	}
}

export function rememberSample(projectId: string, sampleId: string) {
	try {
		localStorage.setItem(storageKey(projectId), sampleId);
	} catch {
		// As above: forgetting the choice costs a click, nothing more.
	}
}

/**
 * Which of a project's samples a view opens on: the one the link names, else
 * the one last chosen here, else the default. A link naming a sample that has
 * since been deleted falls through rather than failing, since the views
 * would only answer it with a 404.
 */
export function chooseSample(
	samples: SamplePublic[],
	asked: string | null,
	remembered: string | null
): SamplePublic | null {
	return (
		samples.find((sample) => sample.id === asked) ??
		samples.find((sample) => sample.id === remembered) ??
		samples.find((sample) => sample.is_default) ??
		samples[0] ??
		null
	);
}

/** `url` naming `sampleId` as its sample. */
export function withSample(url: URL, sampleId: string): URL {
	const next = new URL(url);
	next.searchParams.set(SAMPLE_PARAM, sampleId);
	return next;
}

/** A query string (`''` or `?…`) with the sample added. */
export function searchWithSample(search: string, sampleId: string): string {
	const params = new URLSearchParams(search);
	params.set(SAMPLE_PARAM, sampleId);
	return `?${params.toString()}`;
}

/**
 * One list per project for the life of the tab: every analysis navigation
 * passes through the layout that reads it, and a list that changes only when
 * someone edits a sample is not worth a request each time. The Sample page
 * forgets it after every change it makes (`forgetSamples`), and on opening,
 * so the sizes shown are fresh where they are read closely.
 */
const lists = new Map<string, Promise<SamplePublic[] | null>>();

export function projectSamples(projectId: string): Promise<SamplePublic[] | null> {
	let list = lists.get(projectId);
	if (!list) {
		list = Samples.listSamples({ path: { project_id: projectId } }).then(({ data }) => {
			// A failed read is not kept, so the next navigation asks again.
			if (!data) lists.delete(projectId);
			return data ?? null;
		});
		lists.set(projectId, list);
	}
	return list;
}

export function forgetSamples(projectId: string) {
	lists.delete(projectId);
}

/** "123 interviews", for a sample's size. */
export function interviewCount(n: number) {
	return `${n.toLocaleString()} ${n === 1 ? 'interview' : 'interviews'}`;
}
