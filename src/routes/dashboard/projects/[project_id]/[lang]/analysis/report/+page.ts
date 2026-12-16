import { Report } from '$lib/api';

import { fetchRuleNames } from '../samples/rules';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = async ({ params, parent }) => {
	// The analysis sample, settled by the layout: the report counts over it.
	// Empty for a demo account, whose request is refused (and held) whatever
	// it names.
	const { sample } = await parent();
	const sampleId = sample?.id ?? '';
	return {
		// What the printed cover names the sample's rules with. Not awaited,
		// like the distributions.
		ruleNames: sample ? fetchRuleNames(params.project_id, sample.rules, params.lang) : null,
		project_id: params.project_id,
		// Started here rather than in the component so it is under way before
		// the page exists: `app.html` opts into `preload-data="hover"`, so this
		// usually goes out while the pointer is still on the link and the cards
		// have their answers by the time they mount. Deliberately not awaited --
		// navigation must not wait on it, and the skeletons cover the gap when
		// it does not arrive in time.
		distributions: Report.getProjectItemDistributions({
			path: { project_id: params.project_id },
			query: { sample_id: sampleId }
		})
	};
};
