<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { interviewCount, withSample } from '$lib/analysis/samples';
	import type { SamplePublic } from '$lib/api/types.gen';
	import Select from '$lib/components/Select.svelte';
	import { formatDay } from '$lib/utils/datetime';

	/**
	 * Which sample the view counts over, and the way to another: set in the
	 * view's title row, since it is what the view's numbers are about.
	 *
	 * Read from the analysis layout's data, so a view only places it. The same
	 * sample holds for every analysis view: changing it here changes it for all
	 * of them, and the view starts afresh on the new population (the layout
	 * remounts it).
	 */

	let samples = $derived((page.data.samples ?? []) as SamplePublic[]);
	let sample = $derived((page.data.sample ?? null) as SamplePublic | null);

	let projectId = $derived(page.params.project_id ?? '');
	let lang = $derived(page.params.lang ?? '');

	let items = $derived(
		samples.map((s) => ({
			value: s.id,
			label: `${s.name}${s.is_default ? ' (default)' : ''} · ${interviewCount(s.size)}`
		}))
	);

	// Bound to the picker, and put back by the navigation that follows a
	// choice: the URL, not this, is where the sample is decided.
	let chosen = $derived(sample?.id ?? '');

	function choose(id: string) {
		if (!id || id === sample?.id) return;
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- this page with another sample, not a route
		goto(withSample(page.url, id), { keepFocus: true, noScroll: true });
	}
</script>

<!-- Demo accounts have no samples: the restriction overlay covers the page. -->
{#if page.data.user?.scope !== 'demo'}
	<div
		class="flex shrink-0 items-center gap-2 text-sm print:hidden"
		data-tour="analysis-sample"
		title={sample?.description || undefined}
	>
		<i class="fa-solid fa-users text-gray-400" aria-hidden="true"></i>
		{#if sample}
			<Select
				{items}
				bind:value={() => chosen, (id) => choose(id)}
				class="h-9 w-72"
				aria-label="Sample the view counts over"
			/>
			{#if sample.frozen_at}
				<i
					class="fa-solid fa-snowflake text-sky-600"
					title="Frozen on {formatDay(
						sample.frozen_at
					)}: it holds the interviews it held then, and new ones do not join it."
				></i>
			{/if}
			{#if (sample.stale ?? []).length > 0}
				<i
					class="fa-solid fa-triangle-exclamation text-amber-600"
					title="A survey rule names a question or option the guide no longer has. Open the sample to review it."
				></i>
			{/if}
		{:else}
			<span class="text-gray-500">Could not load the samples.</span>
		{/if}
		<a
			href={resolve(`/dashboard/projects/${projectId}/${lang}/analysis/samples`)}
			class="flex h-9 w-9 items-center justify-center rounded-md border border-gray-300 bg-white text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-800"
			title="Manage samples"
			aria-label="Manage samples"
		>
			<i class="fa-solid fa-sliders"></i>
		</a>
	</div>
{/if}
