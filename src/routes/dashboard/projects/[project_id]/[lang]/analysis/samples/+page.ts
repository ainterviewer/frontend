import { Projects, Samples, Versions } from '$lib/api';

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, parent }) => {
	// The sample the page opens on, which the layout chose and put in the URL:
	// the one the other analysis views are counting over.
	const { sample } = await parent();
	const path = { project_id: params.project_id };
	// Not awaited: the list is already in hand from the layout, and the page
	// fills these in as they land.
	return {
		stats: sample ? Samples.getSampleStats({ path: { ...path, sample_id: sample.id } }) : null,
		// The draft guide, in its localized form: the one place questions and
		// options carry the ids a sample's survey rules name.
		guide: Projects.getLocalizedGuide({ path }),
		// Published versions only: they are what respondents ran, the only ones
		// a rule offers, and the only ones named for a reader.
		versions: Versions.listContentVersions({ path, query: { kind: ['publish'], limit: 100 } })
	};
};
