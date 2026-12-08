<script lang="ts">
	import { page } from '$app/state';

	import type { PageData } from './$types';
	import Welcome from './Welcome.svelte';

	let { data }: { data: PageData } = $props();
</script>

<!-- SvelteKit reuses this page when the header switches projects: a new
     project or language gets a new editor, with its own content session. -->
{#key `${page.params.project_id}-${page.params.lang}`}
	<Welcome
		initialData={data.welcome}
		initialErrors={data.docErrors}
		availableLanguages={data.available_languages}
		projectName={data.project_name}
	/>
{/key}
