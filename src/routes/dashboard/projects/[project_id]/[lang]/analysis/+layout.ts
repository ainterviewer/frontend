import { redirect } from '@sveltejs/kit';

import {
	chooseSample,
	forgetSamples,
	projectSamples,
	rememberedSample,
	rememberSample,
	SAMPLE_PARAM,
	SAMPLES_DEPENDENCY,
	withSample
} from '$lib/analysis/samples';

import type { LayoutLoad } from './$types';

// The sample is remembered in the browser (`rememberedSample`), and every view
// under here already renders in the browser only.
export const ssr = false;

/**
 * The sample every view under here counts over, settled before any of them
 * asks for data: their loads await this one (`parent()`) and send its id.
 *
 * A URL without a sample is sent on to the one naming it, so the address bar
 * always says which population the numbers describe and a copied link carries
 * it. Only `?sample=` is read from the URL, so a view rewriting its own query
 * string does not re-run this.
 */
export const load: LayoutLoad = async ({ params, url, route, parent, depends }) => {
	depends(SAMPLES_DEPENDENCY);
	const asked = url.searchParams.get(SAMPLE_PARAM);

	// Demo accounts are refused the samples like the rest of analysis, and
	// `demo-interceptor` holds the refusal forever: awaited here, navigation
	// would never finish. Without a sample the views still send their
	// requests, which are refused (and held) the same way.
	const { user } = await parent();
	if (user?.scope === 'demo') return { samples: [], sample: null };

	// The Sample page is where sizes are read closely, so it never shows the
	// list this tab happened to read first.
	if (route.id?.endsWith('/analysis/samples')) forgetSamples(params.project_id);
	const samples = (await projectSamples(params.project_id)) ?? [];
	const sample = chooseSample(samples, asked, rememberedSample(params.project_id));
	if (sample && sample.id !== asked) redirect(307, withSample(url, sample.id));
	if (sample) rememberSample(params.project_id, sample.id);

	return { samples, sample };
};
