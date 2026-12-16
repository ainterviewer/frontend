<script lang="ts">
	import type { Snippet } from 'svelte';

	import { page } from '$app/state';
	import DemoRestrictionOverlay from '$lib/components/DemoRestrictionOverlay.svelte';

	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	let isDemo = $derived(page.data.user?.scope === 'demo');

	// The Sample page is not remounted on a change of sample: choosing one
	// there is a selection on the page, not a new view. Each view shows the
	// sample it counts over in its own title row (`SamplePicker`).
	let onSamplePage = $derived(page.route.id?.endsWith('/analysis/samples') ?? false);
</script>

<!-- The backend refuses demo accounts the analysis routes; `demo-interceptor`
	holds those refusals here, so the pages beneath stay on their skeletons. -->
{#if isDemo}
	<DemoRestrictionOverlay
		title="Analysis unavailable"
		description="You cannot analyse interviews with your current demo access."
	/>
{/if}

<!-- A view counts over one sample from mount to unmount: changing the sample
	starts it afresh rather than leaving every request and cache it holds to
	notice the change. Its own filters are in the URL, so they carry over. -->
{#key onSamplePage ? 'samples' : data.sample?.id}
	{@render children()}
{/key}
